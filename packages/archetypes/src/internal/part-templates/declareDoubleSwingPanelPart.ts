import type { IAutoMoviePartAssembly } from "@automovie/interface";

import type { AutoMovieArchetypePanel } from "../../models/architecture/building/AutoMovieArchetypePanel";
import { AutoMovieArchetypeLocalFrame } from "../../primitives/assembly/AutoMovieArchetypeLocalFrame";
import { AutoMovieArchetypePart } from "../../models/core/AutoMovieArchetypePart";
import { AutoMovieArchetypeLeaves } from "../../templates/mechanisms/AutoMovieArchetypeLeaves";
import { difference } from "../authored-measures/difference";
import { scaled } from "../authored-measures/scaled";
import { sum } from "../authored-measures/sum";
import { asPartUse } from "./asPartUse";

const IDENTITY = [0, 0, 0, 1] as const;
const Y_TO_NEG_Y = [1, 0, 0, 0] as const;

/**
 * Declare a frameless two-leaf opposite-signed swinging opening over an empty installation frame.
 */
export function declareDoubleSwingPanelPart(
  leaf: typeof AutoMovieArchetypePanel.leaf,
  params: AutoMovieArchetypePanel.IDoubleSwingParams = {},
): IAutoMoviePartAssembly {
  const openingWidth = params.openingWidth ?? 1.2;
  const leafHeight = params.leafHeight ?? 1.2;
  const bottomGap = params.bottomGap ?? 0.5;
  const thickness = params.thickness ?? 0.036;
  const jambGap = params.jambGap ?? 0.004;
  const meetingGap = params.meetingGap ?? 0.006;
  const swing = params.swing ?? 90;
  const material: string = params.material ?? "wood";

  const halfOpening = scaled(0.5, openingWidth);
  const halfThickness = scaled(0.5, thickness);
  const leafWidth = difference(
    difference(halfOpening, jambGap),
    scaled(0.5, meetingGap),
  );
  const jambOffset = difference(difference(halfOpening, jambGap), halfThickness);
  const leftJambX = jambOffset;
  const rightJambX = scaled(-1, jambOffset);
  const hingeY = sum(bottomGap, scaled(0.2, leafHeight));
  const negSwing = scaled(-1, swing);

  const installFrame = AutoMovieArchetypePart.frame(
    {
      mount: { frame: { xyz: [0, 0, 0], xyzw: IDENTITY }, accepts: "base" },
      leftJamb: {
        frame: { xyz: [leftJambX, hingeY, 0], xyzw: IDENTITY },
        accepts: "support",
      },
      rightJamb: {
        frame: { xyz: [rightJambX, hingeY, 0], xyzw: Y_TO_NEG_Y },
        accepts: "support",
      },
    },
    {
      passage: {
        frame: { xyz: [0, 0, 0], xyzw: IDENTITY },
        surface: {
          type: "rectangle",
          width: openingWidth,
          depth: thickness,
        },
        width: openingWidth,
        height: sum(bottomGap, leafHeight),
      },
    },
  );

  const leftLeafUse =
    params.leftLeaf !== undefined
      ? asPartUse(params.leftLeaf)
      : AutoMovieArchetypePart.use(
          leaf({
            width: leafWidth,
            height: leafHeight,
            thickness,
            hingeSide: "left",
            material,
          }),
        );

  const rightLeafUse =
    params.rightLeaf !== undefined
      ? asPartUse(params.rightLeaf)
      : AutoMovieArchetypePart.use(
          leaf({
            width: leafWidth,
            height: leafHeight,
            thickness,
            hingeSide: "right",
            material,
          }),
        );

  const pair = AutoMovieArchetypeLeaves.part({
    base: "install", body: installFrame,
    leaves: {
      leftLeaf: {
        part: leftLeafUse, at: AutoMovieArchetypePart.ref("install", "leftJamb"), joinName: "leftSwing",
        joinPort: "hinge",
        demand: { mount: leftLeafUse.slot?.demand?.mount ?? "hinge" },
        swing: [negSwing, swing],
      },
      rightLeaf: {
        part: rightLeafUse, at: AutoMovieArchetypePart.ref("install", "rightJamb"), joinName: "rightSwing",
        joinPort: "hinge",
        demand: { mount: rightLeafUse.slot?.demand?.mount ?? "hinge" },
        swing: [negSwing, swing],
      },
    },
  });
  // Supplied leaves can differ in material, shape or fittings.
  const symmetries = params.leftLeaf === undefined && params.rightLeaf === undefined
    ? [AutoMovieArchetypeLocalFrame.mirrorSides({
        id: "sides",
        across: "x",
        pairs: [["leftSwing", "rightSwing"], ["leftPush", "rightPush"]],
      })]
    : undefined;
  return {
    ...pair,
    ports: {
      mount: AutoMovieArchetypePart.ref("install", "mount"),
    },
    sites: {
      leftPush: AutoMovieArchetypePart.ref("leftLeaf", "push"),
      rightPush: AutoMovieArchetypePart.ref("rightLeaf", "push"),
      passage: AutoMovieArchetypePart.ref("install", "passage"),
    },
    ...(params.spring !== undefined
      ? {
          rig: {
            ...(symmetries === undefined ? {} : { symmetries }),
            coordinates: [
              {
                coordinate: { of: "leftSwing" },
                stiffness: params.spring.stiffness,
                damping: params.spring.damping,
                rest: 0,
              },
              {
                coordinate: { of: "rightSwing" },
                stiffness: params.spring.stiffness,
                damping: params.spring.damping,
                rest: 0,
              },
            ],
            loose: [
              {
                type: "joints",
                id: "leaves",
                joints: ["leftSwing", "rightSwing"],
              },
            ],
          },
        }
      : symmetries === undefined ? {} : { rig: { symmetries } }),
  };
}
