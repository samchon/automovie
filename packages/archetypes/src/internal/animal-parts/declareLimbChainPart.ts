import type {
  IAutoMoviePartAssembly,
  IAutoMoviePartAxis,
  IAutoMoviePartFixed,
  IAutoMoviePartLeaf,
  IAutoMoviePartUse,
} from "@automovie/interface";

import { scaled } from "../authored-measures/scaled";
import { turning } from "../part-templates/mechanism/turning";
import { PART_FRAMES } from "../part-templates/PART_FRAMES";
import { partPort } from "../part-templates/partPort";
import { AutoMovieArchetypePart as A } from "../../models/core/AutoMovieArchetypePart";
import type { PartMeasure } from "./PartMeasure";

/**
 * Declare an articulated multi-link animal limb chain with a stated resting bend for each bone.
 *
 * Each bone pivots about `+X` (sagittal flexion/extension) with explicit closed limits and
 * exposes a distal `foot` contact site at the terminal tip.
 */
export function declareLimbChainPart(input: {
  readonly bones: readonly {
    readonly key: string;
    readonly jointName: string;
    readonly length: PartMeasure;
    /** Vertical drop as a fraction of the bone length. A raised knee has a negative drop. */
    readonly drop: number;
    /** Which side of a vertical through the joint the far end lies on at rest. */
    readonly toward: "front" | "back" | "left" | "right";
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

  for (let i: number = 0; i < input.bones.length; i += 1) {
    const bone = input.bones[i]!;
    const isLast: boolean = i === input.bones.length - 1;
    // Each fore and aft flexion axis remains parallel to X, even on a splayed leg.
    const lateral = bone.toward === "left" || bone.toward === "right";
    const axis = lateral ? "z" : "x";
    const sign = bone.toward === "left" || bone.toward === "back" ? 1 : -1;
    const inverse = scaled(sign, { function: "acos", of: -bone.drop });
    const pin = turning(axis, inverse, PART_FRAMES.Y_TO_POS_X);
    const color = bone.color ?? input.color;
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
        ...(color === undefined ? {} : { color }),
        weight: { type: "allocated", share: isLast ? bone.share * 0.8 : bone.share },
      },
      ports: {
        top: partPort([0, 0, 0], "base", pin),
        hinge: partPort(
          [0, bone.length, 0],
          "support",
          isLast ? turning(axis, inverse, PART_FRAMES.IDENTITY) : pin,
        ),
      },
      ...(bone.drawing !== undefined ? { drawing: bone.drawing } : {}),
    });

    uses[bone.key] = A.use(boneLeaf);
    joins[bone.jointName] = A.hinge(
      A.ref(prevUse, "hinge"),
      A.ref(bone.key, "top"),
      bone.range,
    );
    controls[bone.jointName] = { joint: bone.jointName };
    prevUse = bone.key;
    if (!isLast) continue;

    // A round pad keeps the sole below the sloping end of the last bone.
    const sole = partPort([0, scaled(-1, bone.radius), 0], "support");
    uses.pad = A.use(A.leaf({
      element: {
        shape: { type: "sphere", radius: bone.radius },
        material: input.footMaterial ?? bone.material ?? input.material,
        ...(color === undefined ? {} : { color }),
        weight: { type: "allocated", share: bone.share * 0.2 },
      },
      ports: { center: partPort([0, 0, 0], "base"), sole },
      sites: {
        foot: {
          frame: sole.frame,
          surface: { type: "round", radius: bone.radius },
          ...(input.footMaterial === undefined ? {} : { material: input.footMaterial }),
        },
      },
    }));
    joins.pad = A.fixed(A.ref(bone.key, "hinge"), A.ref("pad", "center"));
  }

  return A.assemble({
    base: "socket",
    uses,
    joins,
    ports: {
      base: A.ref("socket", "base"),
      tip: A.ref("pad", "sole"),
    },
    controls,
    sites: {
      foot: A.ref("pad", "foot"),
    },
    ...(input.totalKg !== undefined ? { totalKg: input.totalKg } : {}),
  });
}
