import type {
  IAutoMoviePartAssembly,
  IAutoMoviePartAxis,
  IAutoMoviePartFixed,
  IAutoMoviePartLeaf,
  IAutoMoviePartUse,
} from "@automovie/interface";

import { PART_FRAMES } from "../part-templates/PART_FRAMES";
import { partPort } from "../part-templates/partPort";
import { AutoMovieArchetypePart as A } from "../../models/core/AutoMovieArchetypePart";
import type { PartMeasure } from "./PartMeasure";

/**
 * Declare an articulated multi-link animal limb chain extending along `-Y` from its root port.
 *
 * Each bone pivots about `+X` (sagittal flexion/extension) with explicit closed limits and
 * exposes a distal `foot` contact site at the terminal tip.
 */
export function declareLimbChainPart(input: {
  readonly bones: readonly {
    readonly key: string;
    readonly jointName: string;
    readonly length: PartMeasure;
    readonly radius: PartMeasure;
    readonly range: readonly [PartMeasure, PartMeasure];
    readonly share: number;
    readonly material?: string;
    readonly color?: string;
    readonly drawing?: IAutoMoviePartLeaf["drawing"];
  }[];
  readonly material: string;
  readonly color?: string;
  readonly footMaterial?: string;
  readonly totalKg?: number;
}): IAutoMoviePartAssembly {
  const socket = A.frame({
    base: partPort([0, 0, 0], "base", PART_FRAMES.IDENTITY),
    hinge: partPort([0, 0, 0], "support", PART_FRAMES.Y_TO_POS_X),
  });

  const uses: Record<string, IAutoMoviePartUse> = {
    socket: A.use(socket),
  };
  const joins: Record<string, IAutoMoviePartFixed | IAutoMoviePartAxis> = {};
  const controls: Record<string, IAutoMoviePartAssembly.Control> = {};

  let prevUse: string = "socket";
  let prevHingePort: string = "hinge";
  let lastBoneKey: string = "socket";

  for (let i: number = 0; i < input.bones.length; i += 1) {
    const bone = input.bones[i]!;
    const isLast: boolean = i === input.bones.length - 1;
    const pivotAdapter = A.frame({
      pin: partPort([0, 0, 0], "base", PART_FRAMES.IDENTITY),
      down: partPort([0, 0, 0], "support", PART_FRAMES.Y_TO_NEG_Z),
    });
    const adapterKey: string = `${bone.key}Pivot`;
    uses[adapterKey] = A.use(pivotAdapter);

    const boneLeaf: IAutoMoviePartLeaf = A.leaf({
      element: {
        shape: {
          type: "tube",
          stations: [
            { y: 0, outer: bone.radius, inner: 0 },
            { y: bone.length, outer: bone.radius, inner: 0 },
          ],
        },
        material: bone.material ?? input.material,
        ...((bone.color ?? input.color) !== undefined ? { color: bone.color ?? input.color } : {}),
        weight: { type: "allocated", share: bone.share },
      },
      ports: {
        top: partPort([0, 0, 0], "base", PART_FRAMES.IDENTITY),
        bottom: partPort([0, bone.length, 0], "support", PART_FRAMES.IDENTITY),
        hinge: partPort([0, bone.length, 0], "support", PART_FRAMES.Y_TO_POS_X),
      },
      ...(isLast
        ? {
            sites: {
              foot: {
                frame: {
                  xyz: [0, bone.length, 0],
                  xyzw: PART_FRAMES.IDENTITY,
                },
                surface: {
                  type: "round",
                  radius: bone.radius,
                },
                ...(input.footMaterial !== undefined
                  ? { material: input.footMaterial }
                  : {}),
              },
            },
          }
        : {}),
      ...(bone.drawing !== undefined ? { drawing: bone.drawing } : {}),
    });

    uses[bone.key] = A.use(boneLeaf);
    joins[bone.jointName] = A.hinge(
      A.ref(prevUse, prevHingePort),
      A.ref(adapterKey, "pin"),
      bone.range,
    );
    joins[`${bone.key}Mount`] = A.fixed(
      A.ref(adapterKey, "down"),
      A.ref(bone.key, "top"),
    );
    controls[bone.jointName] = { joint: bone.jointName };

    prevUse = bone.key;
    prevHingePort = "hinge";
    lastBoneKey = bone.key;
  }

  return A.assemble({
    base: "socket",
    uses,
    joins,
    ports: {
      base: A.ref("socket", "base"),
      tip: A.ref(lastBoneKey, "bottom"),
    },
    controls,
    sites: {
      foot: A.ref(lastBoneKey, "foot"),
    },
    ...(input.totalKg !== undefined ? { totalKg: input.totalKg } : {}),
  });
}
