import type { IAutoMoviePartAssembly } from "@automovie/interface";

import type { AutoMovieArchetypePanel } from "../../models/architecture/building/AutoMovieArchetypePanel";
import { AutoMovieArchetypePart as A } from "../../models/core/AutoMovieArchetypePart";
import { difference } from "../authored-measures/difference";
import { scaled } from "../authored-measures/scaled";
import { sum } from "../authored-measures/sum";
import { JOINERY_DRESSES } from "../detail-forms/JOINERY_DRESSES";
import { PART_FRAMES } from "./PART_FRAMES";
import { asPartUse } from "./asPartUse";
import { declarePanelLeafPart } from "./declarePanelLeafPart";
import { partFrame } from "./partFrame";
import { partPort } from "./partPort";

/**
 * Declare a frameless two-leaf opposite-signed swinging opening over an empty installation frame.
 */
export function declareDoubleSwingPanelPart(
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
          declarePanelLeafPart({
            width: leafWidth,
            height: leafHeight,
            thickness,
            hingeSide: "left",
            material,
          }),
        );

  const rightHingeX = scaled(-1, difference(scaled(0.5, leafWidth), halfThickness));
  const rightLeafUse =
    params.rightLeaf !== undefined
      ? asPartUse(params.rightLeaf)
      : A.use(
          A.leaf({
            element: {
              shape: {
                type: "box",
                width: leafWidth,
                height: leafHeight,
                depth: thickness,
              },
              material,
              weight: { type: "density", kgPerM3: 600 },
            },
            ports: {
              hinge: partPort(
                [rightHingeX, scaled(-0.3, leafHeight), 0],
                "base",
                PART_FRAMES.Y_TO_NEG_Y,
              ),
            },
            sites: {
              push: {
                frame: partFrame([0, 0, halfThickness], PART_FRAMES.Y_TO_POS_Z),
                surface: {
                  type: "rectangle",
                  width: leafWidth,
                  depth: leafHeight,
                },
                material,
              },
            },
            drawing: JOINERY_DRESSES.leaf,
          }),
        );

  return A.assemble({
    base: "install",
    uses: {
      install: A.use(installFrame),
      leftLeaf: leftLeafUse,
      rightLeaf: rightLeafUse,
    },
    joins: {
      leftSwing: A.hinge(
        A.ref("install", "leftJamb"),
        A.ref("leftLeaf", "hinge"),
        [negSwing, swing],
      ),
      rightSwing: A.hinge(
        A.ref("install", "rightJamb"),
        A.ref("rightLeaf", "hinge"),
        [negSwing, swing],
      ),
    },
    ports: {
      mount: A.ref("install", "mount"),
    },
    sites: {
      leftPush: A.ref("leftLeaf", "push"),
      rightPush: A.ref("rightLeaf", "push"),
      passage: A.ref("install", "passage"),
    },
    controls: {
      leftSwing: { joint: "leftSwing" },
      rightSwing: { joint: "rightSwing" },
    },
    ...(params.spring !== undefined
      ? {
          rig: {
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
      : {}),
  });
}
