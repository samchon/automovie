import {
  AutoMovieGeometryPhysicalHull,
  AutoMovieGeometryPhysicalHullFaces as Hull,
  AutoMovieGeometryVector3 as V,
} from "@automovie/geometry";
import type {
  AutoMovieHumanoidBone,
  IAutoMovieCompilerModel,
  IAutoMovieCompilerRegistry,
  IAutoMovieModelProducts,
  IAutoMovieModelReader,
  IAutoMoviePhysicalShape,
  IAutoMovieResult,
  IAutoMovieVector3,
} from "@automovie/interface";

import { humanFinding } from "./humanFinding";
import type { humanSegmentLayout } from "./humanSegmentLayout";

type Point = IAutoMovieVector3;
type Layout = ReturnType<typeof humanSegmentLayout>;
type Finding = IAutoMovieCompilerRegistry.IRelative<IAutoMovieModelReader.Finding>;

interface IGeometry {
  readonly layout: Layout;
  readonly joints: IAutoMovieModelProducts.IHumanoid["joints"];
  readonly modules: IAutoMovieCompilerModel.IRings["modules"];
}

interface ISolid {
  readonly carrier: Layout[number];
  readonly shapes: IAutoMoviePhysicalShape[];
}

// Each band is the same convex section pair as the polygon drawing. End
// poles close the volume. Store vertices in the carrier frame so shape
// requests need neither a mass observation nor a centroid calculation.
export function humanSegmentGeometry(
  input: IGeometry,
): IAutoMovieResult<readonly ISolid[], Finding, null> {
  const { layout, joints, modules } = input;
  const bindings = new Map(joints.map((joint) => [joint.bone, joint.carrier]));
  const carriers = new Map(layout.map((row) => [row.bone, row]));
  const shapes = new Map<AutoMovieHumanoidBone, IAutoMoviePhysicalShape[]>();
  const factory = AutoMovieGeometryPhysicalHull.createShapeFactory();
  const errors: Finding[] = [];
  const solids: ISolid[] = [];
  for (const module of modules) {
    const bone = bindings.get(module.bone);
    const carrier = bone && carriers.get(bone);
    if (!carrier || !bone) {
      errors.push(humanFinding("human.segmentGeometry", "reference", ["observations"],
        "a registered physical carrier", `Unbound module ${module.bone}.`));
      continue;
    }
    const pieces = shapes.get(bone) ?? [];
    shapes.set(bone, pieces);
    const local = (p: Point): Point => V.subtract({ x: p.z, y: p.y, z: p.x }, carrier.origin);
    const layers: Point[][] = module.rings.map((ring) => ring.points.map(local));
    if (module.basePole !== undefined) layers.unshift([local(module.basePole)]);
    if (module.pole !== null) layers.push([local(module.pole)]);
    if (layers.length < 2) {
      errors.push(humanFinding("human.segmentGeometry", "unsupported", ["observations"],
        "a closed band between adjacent sections", `No collision band on ${module.bone}.`));
      continue;
    }
    for (let i: number = 1; i < layers.length; ++i) {
      const id: string = `${module.bone}.${i - 1}`;
      try {
        const points: Point[] = [...layers[i - 1]!, ...layers[i]!];
        const hull = Hull.build(points, false);
        if (!hull.faces.length || !(hull.depth > 0 && hull.buried <= hull.tolerance))
          throw new Error("Collapsed band or buried section vertex.");
        pieces.push(factory.shape(id, "skin", { x: 0, y: 0, z: 0 }, points, hull));
      } catch (error) {
        errors.push(humanFinding("human.segmentGeometry", "unsupported", ["observations"],
          `a closed convex band for ${id}`, error instanceof Error ? error.message : "Invalid collision geometry."));
      }
    }
  }
  for (const carrier of layout) {
    const pieces = shapes.get(carrier.bone);
    if (pieces?.length) solids.push({ carrier, shapes: pieces });
    else if (!pieces)
      errors.push(humanFinding("human.segmentGeometry", "unsupported", ["observations"],
        `registered solids for ${carrier.bone}`, `No collision geometry on ${carrier.bone}.`));
  }
  return errors.length ? { success: false, value: null, errors } : { success: true, value: solids };
}
