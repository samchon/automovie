import type {
  IAutoMoviePartAssembly,
  IAutoMoviePartAxis,
  IAutoMoviePartFixed,
  IAutoMoviePartLeaf,
  IAutoMoviePartUse,
} from "@automovie/interface";

import { scaled } from "../authored-measures/scaled";
import { PART_FRAMES } from "../part-templates/PART_FRAMES";
import { partPort } from "../part-templates/partPort";
import { AutoMovieArchetypePart } from "../../../../primitives/assembly/AutoMovieArchetypePart";
import { AutoMovieArchetypeTurned } from "../../../../primitives/shapes/AutoMovieArchetypeTurned";
import type { PartMeasure } from "./PartMeasure";

/**
 * Declare an articulated multi-link animal limb chain with a stated resting bend for each bone.
 *
 * Each bone pivots about `+X` (sagittal flexion/extension) with explicit closed limits and
 * exposes a distal `foot` contact site at the terminal tip.
 */
export function declareLimbChainPart(input: {
  /** Height of the root above the common support plane, metres. */
  readonly height: PartMeasure;
  readonly bones: readonly {
    readonly key: string;
    readonly jointName: string;
    readonly length: PartMeasure;
    /** Drop in metres, negative for a raised knee. The last pad meets the ground. */
    readonly drop: PartMeasure | "ground";
    /** Which side of a vertical through the joint the far end lies on at rest. */
    readonly toward: "front" | "back" | "left" | "right";
    readonly radius: PartMeasure;
    readonly range: readonly [PartMeasure, PartMeasure];
    readonly share: PartMeasure;
    readonly material?: string;
    readonly color?: string;
    readonly drawing?: IAutoMoviePartLeaf["drawing"];
  }[];
  readonly material: string;
  readonly color?: string;
  readonly footMaterial?: string;
  readonly totalKg?: number;
}): IAutoMoviePartAssembly {
  const socket = AutoMovieArchetypePart.frame({
    base: partPort([0, 0, 0], "base", PART_FRAMES.IDENTITY),
    hinge: partPort([0, 0, 0], "support", PART_FRAMES.Y_TO_POS_X),
  });

  const uses: Record<string, IAutoMoviePartUse> = {
    socket: AutoMovieArchetypePart.use(socket),
  };
  const joins: Record<string, IAutoMoviePartFixed | IAutoMoviePartAxis> = {};
  const controls: Record<string, IAutoMoviePartAssembly.Control> = {};

  let height: PartMeasure = input.height;
  let prevUse: string = "socket";

  for (let i: number = 0; i < input.bones.length; i += 1) {
    const bone = input.bones[i]!;
    const isLast: boolean = i === input.bones.length - 1;
    // Each fore and aft flexion axis remains parallel to X, even on a splayed leg.
    const lateral = bone.toward === "left" || bone.toward === "right";
    // Each hinge is stated relative to the supporting plane. The terminal axis ends
    // one pad radius above it, regardless of the lengths and drops of the preceding bars.
    const rise: PartMeasure = bone.drop === "ground"
      ? { operator: "-", left: bone.radius, right: height }
      : scaled(-1, bone.drop);
    // The ports face back into the support frame, so the sense is opposite the bone's bend.
    const rest = {
      axis: lateral ? "z" : "x",
      length: bone.length,
      projection: rise,
      sense: bone.toward === "left" || bone.toward === "back" ? "positive" : "negative",
    } as const;
    height = { operator: "+", left: height, right: rise };
    // Match the socket's +X hinge axis and tangent. The pad uses the level frame alone.
    const pin = [rest, { axis: "x", degrees: -90 }, { axis: "z", degrees: -90 }] as const;
    const color = bone.color ?? input.color;
    const turned = AutoMovieArchetypeTurned.solid({
      stations: [
        { y: 0, radius: bone.radius },
        { y: bone.length, radius: bone.radius },
      ],
      matter: {
        material: bone.material ?? input.material,
        ...(color === undefined ? {} : { color }),
        weight: { type: "allocated", share: isLast ? scaled(0.8, bone.share) : bone.share },
      },
      ...(bone.drawing !== undefined ? { drawing: bone.drawing } : {}),
    });
    const boneLeaf: IAutoMoviePartLeaf = {
      ...turned,
      ports: {
        top: {
          accepts: "base",
          frame: { type: "turns", xyz: [0, 0, 0], turns: pin },
        },
        hinge: {
          accepts: "support",
          frame: { type: "turns", xyz: [0, bone.length, 0], turns: isLast ? [rest] : pin },
        },
      },
    };

    uses[bone.key] = AutoMovieArchetypePart.use(boneLeaf);
    joins[bone.jointName] = AutoMovieArchetypePart.hinge(
      AutoMovieArchetypePart.ref(prevUse, "hinge"),
      AutoMovieArchetypePart.ref(bone.key, "top"),
      bone.range,
    );
    controls[bone.jointName] = { joint: bone.jointName };
    prevUse = bone.key;
    if (!isLast) continue;

    // A round pad keeps the sole below the sloping end of the last bone.
    const sole = partPort([0, scaled(-1, bone.radius), 0], "support");
    const ball = AutoMovieArchetypeTurned.ball({
      radius: bone.radius,
      matter: {
        material: input.footMaterial ?? bone.material ?? input.material,
        ...(color === undefined ? {} : { color }),
        weight: { type: "allocated", share: scaled(0.2, bone.share) },
      },
    });
    uses.pad = AutoMovieArchetypePart.use({
      ...ball,
      ports: { center: partPort([0, 0, 0], "base"), sole },
      sites: {
        foot: {
          frame: { xyz: sole.frame.xyz, xyzw: PART_FRAMES.Y_TO_NEG_Y },
          holds: { turnY: { type: "open" } },
          surface: { type: "round", radius: bone.radius },
          ...(input.footMaterial === undefined ? {} : { material: input.footMaterial }),
        },
      },
    });
    joins.pad = AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref(bone.key, "hinge"), AutoMovieArchetypePart.ref("pad", "center"));
  }

  return AutoMovieArchetypePart.assemble({
    base: "socket",
    uses,
    joins,
    ports: {
      base: AutoMovieArchetypePart.ref("socket", "base"),
      tip: AutoMovieArchetypePart.ref("pad", "sole"),
    },
    controls,
    sites: {
      foot: AutoMovieArchetypePart.ref("pad", "foot"),
    },
    ...(input.totalKg !== undefined ? { totalKg: input.totalKg } : {}),
  });
}
