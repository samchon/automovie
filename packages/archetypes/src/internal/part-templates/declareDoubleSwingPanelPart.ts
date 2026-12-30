import type { IAutoMoviePartAssembly } from "@automovie/interface";

import { sidesAlike } from "../contact-surfaces/sidesAlike";
import type { AutoMovieArchetypePanel } from "../../models/architecture/building/AutoMovieArchetypePanel";
import { AutoMovieArchetypePart as A } from "../../models/core/AutoMovieArchetypePart";
import { difference } from "../authored-measures/difference";
import { scaled } from "../authored-measures/scaled";
import { sum } from "../authored-measures/sum";
import { PART_FRAMES } from "./PART_FRAMES";
import { AutoMovieArchetypeLeaves as Leaves } from "../../templates/AutoMovieArchetypeLeaves";
import { asPartUse } from "./asPartUse";
import { partFrame } from "./partFrame";
import { partPort } from "./partPort";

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

  const installFrame = A.frame(
    {
      mount: partPort([0, 0, 0], "base"),
      leftJamb: partPort([leftJambX, hingeY, 0], "support"),
      rightJamb: partPort(
        [rightJambX, hingeY, 0],
        "support",
        PART_FRAMES.Y_TO_NEG_Y,
      ),
    },
    {
      passage: {
        frame: partFrame([0, 0, 0]),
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
      : A.use(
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
      : A.use(
          leaf({
            width: leafWidth,
            height: leafHeight,
            thickness,
            hingeSide: "right",
            material,
          }),
        );

  const pair = Leaves.part({
    base: "install", body: installFrame,
    leaves: {
      leftLeaf: {
        part: leftLeafUse, at: A.ref("install", "leftJamb"), joinName: "leftSwing",
        joinPort: "hinge",
        demand: { mount: leftLeafUse.slot?.demand?.mount ?? "hinge" },
        swing: [negSwing, swing],
      },
      rightLeaf: {
        part: rightLeafUse, at: A.ref("install", "rightJamb"), joinName: "rightSwing",
        joinPort: "hinge",
        demand: { mount: rightLeafUse.slot?.demand?.mount ?? "hinge" },
        swing: [negSwing, swing],
      },
    },
  });
  // Supplied leaves can differ in material, shape or fittings.
  const paired = params.leftLeaf === undefined && params.rightLeaf === undefined
    ? { symmetries: sidesAlike([["leftSwing", "rightSwing"], ["leftPush", "rightPush"]]) }
    : undefined;
  return {
    ...pair,
    ports: {
      mount: A.ref("install", "mount"),
    },
    sites: {
      leftPush: A.ref("leftLeaf", "push"),
      rightPush: A.ref("rightLeaf", "push"),
      passage: A.ref("install", "passage"),
    },
    ...(params.spring !== undefined
      ? {
          rig: {
            ...paired,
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
      : paired === undefined ? {} : { rig: paired }),
  };
}
