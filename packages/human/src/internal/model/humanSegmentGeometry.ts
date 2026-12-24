import {
  AutoMovieGeometryPhysicalHull,
  AutoMovieGeometryPhysicalHullFaces as Hull,
  AutoMovieGeometryVector3 as V,
} from "@automovie/geometry";
import type {
  AutoMovieHumanoidBone,
  IAutoMovieCompilerRegistry,
  IAutoMovieModelProducts,
  IAutoMovieModelReader,
  IAutoMoviePhysicalShape,
  IAutoMovieResult,
  IAutoMovieVector3,
} from "@automovie/interface";

import { HUMAN_CANONICAL_SOLIDS_DIGIT } from "../canonical-body/canonical-solids/HUMAN_CANONICAL_SOLIDS_DIGIT";
import { humanPhalanxCapsule } from "../canonical-body/canonical-solids/humanPhalanxCapsule";
import type { IHumanRings } from "./IHumanRings";
import { humanFinding } from "./humanFinding";
import type { humanSegmentLayout } from "./humanSegmentLayout";

// Each band is the same convex section pair as the polygon drawing. End
// poles close the volume. Store vertices in the carrier frame so shape
// requests need neither a mass observation nor a centroid calculation.
export function humanSegmentGeometry(
  input: IGeometry,
): IAutoMovieResult<readonly ISolid[], Finding, null> {
  const { layout, joints, bones, modules } = input;
  const bindings: Map<string, IGeometry["joints"][number]> = new Map(
    joints.map((joint) => [joint.bone, joint]),
  );
  const radii: Map<string, number> = new Map();
  for (const { bone, radius } of bones)
    if (HUMAN_CANONICAL_SOLIDS_DIGIT.test(bone)) radii.set(bone, radius);
  const ends: Map<AutoMovieHumanoidBone, Point> = new Map();
  for (const { parent, origin } of layout)
    if (parent && HUMAN_CANONICAL_SOLIDS_DIGIT.test(parent))
      ends.set(parent, origin);
  const carriers = new Map(layout.map((row) => [row.bone, row]));
  const shapes = new Map<AutoMovieHumanoidBone, IAutoMoviePhysicalShape[]>();
  const factory = AutoMovieGeometryPhysicalHull.createShapeFactory();
  const errors: Finding[] = [];
  const solids: ISolid[] = [];
  for (const module of modules) {
    const joint: IGeometry["joints"][number] | undefined = bindings.get(
      module.bone,
    );
    const carrier: Layout[number] | undefined = joint &&
      carriers.get(joint.carrier);
    if (!carrier || !joint) {
      errors.push(
        humanFinding(
          "human.segmentGeometry",
          "reference",
          ["observations"],
          "a registered physical carrier",
          `Unbound module ${module.bone}.`,
        ),
      );
      continue;
    }
    const { bone } = carrier;
    const pieces = shapes.get(bone) ?? [];
    shapes.set(bone, pieces);
    if (HUMAN_CANONICAL_SOLIDS_DIGIT.test(bone)) {
      const radius: number | undefined = radii.get(bone);
      const { tip } = joint;
      const end: Point | undefined = tip
        ? { x: tip[0], y: tip[1], z: tip[2] }
        : ends.get(bone);
      if (!end || radius === undefined || pieces.length || bone !== module.bone) {
        errors.push(
          humanFinding(
            "human.segmentGeometry",
            "unsupported",
            ["observations"],
            "one measured phalanx per carrier",
            `Incomplete or duplicate phalanx on ${bone}.`,
          ),
        );
        continue;
      }
      try {
        pieces.push(
          humanPhalanxCapsule(carrier.origin, end, radius, tip !== null),
        );
      } catch (error) {
        errors.push(
          humanFinding(
            "human.segmentGeometry",
            "range",
            ["observations"],
            `a measured capsule for ${bone}`,
            error instanceof Error ? error.message : "Invalid phalanx.",
          ),
        );
      }
      continue;
    }
    const local = (p: Point): Point => V.subtract(
      { x: p.z, y: p.y, z: p.x },
      carrier.origin,
    );
    const layers: Point[][] = module.rings.map((ring) =>
      ring.points.map(local),
    );
    if (module.basePole !== undefined) layers.unshift([local(module.basePole)]);
    if (module.pole !== null) layers.push([local(module.pole)]);
    if (layers.length < 2) {
      errors.push(
        humanFinding(
          "human.segmentGeometry",
          "unsupported",
          ["observations"],
          "a closed band between adjacent sections",
          `No collision band on ${module.bone}.`,
        ),
      );
      continue;
    }
    for (let i: number = 1; i < layers.length; ++i) {
      const id: string = `${module.bone}.${i - 1}`;
      try {
        const points: Point[] = [...layers[i - 1]!, ...layers[i]!];
        const hull = Hull.build(points, false);
        if (
          !hull.faces.length ||
          !(hull.depth > 0 &&
          hull.buried <= hull.tolerance)
        )
          throw new Error("Collapsed band or buried section vertex.");
        pieces.push(
          factory.shape(id, "skin", { x: 0, y: 0, z: 0 }, points, hull),
        );
      } catch (error) {
        errors.push(
          humanFinding(
            "human.segmentGeometry",
            "unsupported",
            ["observations"],
            `a closed convex band for ${id}`,
            error instanceof Error
              ? error.message
              : "Invalid collision geometry.",
          ),
        );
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
  return errors.length
    ? { success: false, value: null, errors }
    : { success: true, value: solids };
}
type Point = IAutoMovieVector3;
type Layout = ReturnType<typeof humanSegmentLayout>;

type Finding = IAutoMovieCompilerRegistry.IRelative<IAutoMovieModelReader.Finding>;

interface IGeometry {
  readonly layout: Layout;
  readonly joints: IAutoMovieModelProducts.IHumanoid["joints"];
  readonly bones: IAutoMovieModelProducts["polygonBind"];
  readonly modules: IHumanRings["modules"];
}

interface ISolid {
  readonly carrier: Layout[number];
  readonly shapes: IAutoMoviePhysicalShape[];
}
