import {
  AutoMovieGeometryPhysicalHull,
  AutoMovieGeometryPhysicalHullFaces as Hull,
  AutoMovieGeometryPhysics,
  AutoMovieGeometryVector3 as V,
} from "@automovie/geometry";
import type {
  AutoMovieHumanoidBone,
  IAutoMovieCombinePhysicalMassProperties,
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
type Part = IAutoMovieCombinePhysicalMassProperties.IPart;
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
  readonly properties: Part;
}

// Each band is the same convex section pair as the polygon drawing. End
// poles close the volume. MuJoCo da8449a12f4c src/user/user_mesh.cc:1249-1302,
// 1688-1753 and test/user/user_mesh_test.cc:1198-1211 integrate convex solids.
export function humanSegmentGeometry(
  input: IGeometry,
): IAutoMovieResult<readonly ISolid[], Finding, null> {
  const { layout, joints, modules } = input;
  const bindings = new Map(joints.map((joint) => [joint.bone, joint.carrier]));
  const carriers = new Map(layout.map((row) => [row.bone, row]));
  const shapes = new Map<AutoMovieHumanoidBone, IAutoMoviePhysicalShape[]>();
  const volumes = new Map<AutoMovieHumanoidBone, Part[]>();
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
    const parts = volumes.get(bone) ?? [];
    shapes.set(bone, pieces);
    volumes.set(bone, parts);
    const local = (p: Point): Point => V.subtract({ x: p.z, y: p.y, z: p.x }, carrier.origin);
    const layers: Point[][] = module.rings.map((ring) => ring.points.map(local));
    if (module.basePole !== undefined) layers.unshift([local(module.basePole)]);
    if (module.pole !== null) layers.push([local(module.pole)]);
    for (let i: number = 1; i < layers.length; ++i) {
      const id: string = `${module.bone}.${i - 1}`;
      try {
        const points: Point[] = [...layers[i - 1]!, ...layers[i]!];
        const hull = Hull.build(points, false);
        if (!hull.faces.length || hull.buried > hull.tolerance)
          throw new Error("Collapsed band or buried section vertex.");
        const solid = AutoMovieGeometryPhysics.hullFacesMass(hull);
        if (!(solid.volume > 0 && Number.isFinite(solid.volume))) throw new Error("Invalid volume.");
        const centre: Point = solid.centerOfMass;
        pieces.push(factory.shape(id, "skin", centre, Hull.shift(points, centre), Hull.shiftHull(hull, centre)));
        // Unit density here keeps the solid independent of mass edits.
        parts.push({
          mass: solid.volume, centerOfMass: centre, inertia: V.scale(solid.inertia, solid.volume),
          inertiaRotation: solid.inertiaRotation,
        });
      } catch (error) {
        errors.push(humanFinding("human.segmentGeometry", "unsupported", ["observations"],
          `a closed convex band for ${id}`, error instanceof Error ? error.message : "Invalid collision geometry."));
      }
    }
  }
  for (const carrier of layout) {
    const parts = volumes.get(carrier.bone);
    try {
      if (!parts?.length) throw new Error(`No collision geometry on ${carrier.bone}.`);
      const properties = AutoMovieGeometryPhysics.combineMassProperties(parts);
      if (!(properties.mass > 0 && Number.isFinite(properties.mass)))
        throw new Error(`Invalid solid volume for ${carrier.bone}.`);
      solids.push({ carrier, shapes: shapes.get(carrier.bone)!, properties });
    } catch (error) {
      errors.push(humanFinding("human.segmentGeometry", "unsupported", ["observations"],
        `registered solids for ${carrier.bone}`, error instanceof Error ? error.message : "Invalid inertia."));
    }
  }
  return errors.length ? { success: false, value: null, errors } : { success: true, value: solids };
}
