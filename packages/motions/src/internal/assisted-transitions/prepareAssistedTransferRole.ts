import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanAssistedTransfer,
} from "@automovie/interface";

import { ASSISTED_TRANSFER_HELPED } from "./ASSISTED_TRANSFER_HELPED";
import { ASSISTED_TRANSFER_HELPER } from "./ASSISTED_TRANSFER_HELPER";
import { declareAssistedTransferClock } from "./declareAssistedTransferClock";
import { declareAssistedTransferSupport } from "./declareAssistedTransferSupport";

/**
 * Perform one role of a helped transfer from one seat to another.
 *
 * The helped person rises, steps round, sits on the second seat and ends there.
 * The helper stands facing them and holds their hand from `clasped` to
 * `destinationSupported`.
 *
 * The clasp stays before the trunk, as a caregiver grasps the resident's hand
 * "palm to palm" at "the front of the gait belt" while they "step/pivot toward
 * the surface" (Quality Care Health Foundation, Restorative Nursing Program
 * Certification Trajectory, Medicine LibreTexts 3.7.3.2, public domain).
 * Riccoboni et al. (2021, https://pubmed.ncbi.nlm.nih.gov/33070065/) measured
 * the two people apart over one motion, as these two roles are.
 */
export function prepareAssistedTransferRole(
  context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanAssistedTransfer.IRoleParams>,
): ReturnType<typeof ASSISTED_TRANSFER_HELPED> {
  const { role, partner, clasp, duration, hand: side = "right" }:
    IAutoMovieMotionHumanAssistedTransfer.IRoleParams = context.params;
  const palm: PalmRegion = side === "left" ? "palmLeft" : "palmRight";
  const timing: ReturnType<typeof declareAssistedTransferClock> =
    declareAssistedTransferClock(duration);
  if (role === "helper")
    return ASSISTED_TRANSFER_HELPER(context, {
      timing,
      groups: [[
        {
          type: "gripOn",
          props: {
            target: { type: "site", entity: partner, site: palm },
            side,
            // The helper may turn in the plane of the two palms, whose normal
            // is the partner's palm site's outward +Y.
            freedom: {
              type: "slab",
              normal: { x: 0, y: 1, z: 0 },
              of: { type: "site", entity: partner, site: palm },
            },
            time: "stand",
            release: "release",
            back: "end",
          },
        },
      ]],
    });
  return ASSISTED_TRANSFER_HELPED(context, {
    timing,
    operands: [declareAssistedTransferSupport(context.params)],
    groups: [[
      {
        type: "reachArm",
        props: {
          side,
          stages: [
            {
              type: "goal",
              goal: {
                effector: { type: "hand", side },
                // The clasp keeps the place it has beside the chest at the entry.
                target: {
                  type: "kept",
                  of: {
                    type: "world",
                    transform: {
                      position: clasp,
                      rotation: { x: 0, y: 0, z: 0, w: 1 },
                    },
                  },
                  from: { type: "link", link: "chest" },
                  to: { type: "link", link: "chest" },
                },
                track: "live",
              },
              start: "stand",
              end: "release",
            },
          ],
          back: "end",
        },
      },
      {
        type: "contact",
        props: {
          part: `${side}Hand`,
          kind: "grip",
          start: "stand",
          end: "release",
          support: {
            kind: "person",
            subject: partner,
            type: "region",
            region: palm,
          },
        },
      },
    ]],
  });
}

type PalmRegion = `palm${Capitalize<AutoMovieHumanSide>}`;
