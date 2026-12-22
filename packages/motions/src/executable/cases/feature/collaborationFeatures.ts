import { AutoMovieMotionHumanCollaboration as Collaboration } from "../../../templates/interaction/social/AutoMovieMotionHumanCollaboration";
import { socialActCase } from "../internal/socialActCase";
import type { IMotionFeatureCase } from "./IMotionFeatureCase";

const { ONE, FACING, BESIDE, prop } = socialActCase;

const ROUTE = {
  target: { type: "world", transform: {
    position: { x: 0, y: 0, z: 1.8 }, rotation: { x: 0, y: 0, z: 0, w: 1 },
  } },
} as const;
const TIMING = { approach: 0.7, hold: 2.5, withdraw: 0.6 } as const;

/** Work and protection done together: each performer plays a stated part. */
export function collaborationFeatures(): readonly IMotionFeatureCase[] {
  return [
    socialActCase({
      name: "collaboration-escort", performers: BESIDE, order: ["walk", "release"],
      tracks: [
        ["a", "act", () => escort()[0]],
        ["b", "act", () => escort()[1]],
      ],
    }),
    socialActCase({
      name: "collaboration-pull-rescue", performers: ONE, order: ["ready", "relax"],
      props: [prop("rope", { x: 0, y: 1.05, z: 0.45 }, {
        left: { x: 0.08, y: 0, z: 0 }, right: { x: -0.08, y: 0, z: 0 },
      })],
      tracks: [["a", "act", () => Collaboration.tugOfWarAndPullRescue({
        ...TIMING, mode: "tugOfWar", newtons: 120, share: 0.5,
        grips: {
          left: { type: "site", entity: "rope", site: "left" },
          right: { type: "site", entity: "rope", site: "right" },
        },
      })]],
    }),
    socialActCase({
      name: "collaboration-shield", performers: FACING, order: ["ready", "relax"],
      tracks: [
        ["a", "act", () => shield()[0]],
        ["b", "act", () => shield()[1]],
      ],
    }),
    socialActCase({
      name: "collaboration-bucket-brigade", performers: LINE, order: ["clasp", "release"],
      props: [prop("bucket", { x: 0, y: 1.05, z: 0.3 }, { handle: { x: 0, y: 0.15, z: 0 } })],
      tracks: [
        ["a", "give-bucket-0", () => relay()[0]!.play],
        ["b", "take-bucket-0", () => relay()[1]!.play],
      ],
    }),
  ];
}

const LINE = [
  { subject: "a", body: "m-average" },
  { subject: "b", body: "m-average", at: { x: -0.7, y: 0, z: 0 } },
  { subject: "c", body: "m-average", at: { x: -1.4, y: 0, z: 0 } },
];

function relay() {
  const link = (giver: string, receiver: string) => {
    const meeting = {
      kind: "handover" as const, prop: "bucket",
      roles: [
        { name: "giver", subject: giver, side: "right" as const },
        { name: "receiver", subject: receiver, side: "left" as const },
      ],
      placement: { height: "waist" as const, facing: "medial" as const },
    };
    return {
      meeting: {
        frames: {
          giver: { type: "meeting" as const, meeting, role: "giver" },
          receiver: { type: "meeting" as const, meeting, role: "receiver" },
        },
        width: 0.085,
        dwell: 0.25,
      },
      giverHand: "right" as const,
      receiverHand: "left" as const,
    };
  };
  return Collaboration.bucketBrigadePass({
    line: ["a", "b", "c"], items: [{ prop: "bucket", handle: "handle" }],
    links: [link("a", "b"), link("b", "c")],
  });
}

function escort() {
  return Collaboration.escortByElbowAndGuide({
    ...TIMING, guide: { performer: "b", action: "act" },
    guest: { performer: "a", action: "act" }, route: ROUTE,
    elbow: "elbowLeft", back: "upperBack", side: "right",
  });
}

function shield() {
  return Collaboration.blockAndShieldPartner({
    protector: { performer: "a", action: "act" },
    protected: { performer: "b", action: "act" },
    ...Collaboration.BLOCK_INTENSITIES.urgent, holdSeconds: 2, withdrawSeconds: 0.6,
    route: { target: { type: "world", transform: {
      position: { x: 0, y: 0, z: 0.1 }, rotation: { x: 0, y: 0, z: 0, w: 1 },
    } } },
    threat: { type: "world", transform: {
      position: { x: 0, y: 1.4, z: -2 }, rotation: { x: 0, y: 0, z: 0, w: 1 },
    } },
    arms: {
      left: { type: "world", transform: {
        position: { x: 0.7, y: 1.2, z: -0.2 }, rotation: { x: 0, y: 0, z: 0, w: 1 },
      } },
    },
    back: "upperBack",
  });
}
