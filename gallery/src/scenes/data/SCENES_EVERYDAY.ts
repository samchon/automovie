import type { IAutoMovieMotionHumanMeeting } from "@automovie/interface";
import { AutoMovieMotionHumanMeeting, AutoMovieMotionHumanProxemics } from "@automovie/motions";

import { galleryGestureStroke } from "../../motions/package/galleryGestureStroke";
import type { IScene } from "../structures/IScene";
import { SceneBuild } from "./SceneBuild";
import { SceneTakes } from "./SceneTakes";

const { at, to }: typeof SceneBuild = SceneBuild;

const MEETING_SHAKE: IAutoMovieMotionHumanMeeting.IShared =
  AutoMovieMotionHumanMeeting.share({
    kind: "handshake",
    width: 0.08,
    dwell: 1.2,
    at: {
      type: "world",
      transform: {
        position: { x: 0, y: 1.15, z: 1.815 },
        rotation: { x: 0, y: 0, z: -Math.SQRT1_2, w: Math.SQRT1_2 },
      },
    },
    roles: [
      { name: "initiator", subject: "ana", side: "right" },
      { name: "responder", subject: "ben", side: "right" },
    ],
  });

const MEETING_HIGH_FIVE = [
  { performer: "ana", action: "mt-highfive-ana", role: "initiator", side: "right" },
  { performer: "ben", action: "mt-highfive-ben", role: "responder", side: "right" },
] as const;

const MEETING_HIGH_FIVE_AT = {
  type: "world" as const,
  transform: {
    position: { x: 0, y: 1.65, z: 1.815 },
    rotation: { x: 0, y: Math.SQRT1_2, z: Math.SQRT1_2, w: 0 },
  },
};

const MEETING: SceneBuild.Composition = {
  version: 3,
  seed: "meeting",
  performers: [
    {
      subject: "ana",
      body: "f1",
      x: 0,
      z: -0.6,
      yaw: 0,
      proficiency: "trained",
      actions: [
        // Stops 0.83 m from Ben, the handshake's clasp distance with gesture clearance.
        { name: "walk", params: { to: to(0, 1.4) } },
        // Let Ben finish his nod and settle before the shared clasp.
        { name: "stand", params: { hold: 2 } },
        {
          name: "handshake",
          params: {
            subject: "ana",
            partner: "ben",
            partnerAction: "mt-shake-ben",
            hand: "right",
            hold: 1.2,
            approach: 0.4,
            release: 0.4,
            outcome: "shake",
            role: "initiator",
            meeting: MEETING_SHAKE,
            count: 2,
            cycleSeconds: 0.45,
            amplitude: 0.04,
          },
          anchor: "mt-shake",
        },
        { name: "gesturePalmsUp", params: {} },
        {
          name: "highFive",
          params: {
            approach: 0.4,
            hold: 0.2,
            withdraw: 0.35,
            kind: "highFive",
            participants: MEETING_HIGH_FIVE,
            role: "initiator",
            width: 0.08,
            at: MEETING_HIGH_FIVE_AT,
          },
          anchor: "mt-highfive-ana",
        },
        {
          name: "look",
          params: {
            target: { type: "site", entity: "cal", site: "face" },
            cue: "signal",
            rise: 0.3,
            hold: 0.4,
            fall: 0.3,
          },
          anchor: "mt-look",
        },
        { name: "gestureWave", params: {} },
        { name: "gestureNod", params: {} },
        { name: "gesturePalmsUp", params: {} },
        { name: "stand", params: { hold: 0.6 } },
      ],
    },
    {
      subject: "ben",
      body: "m1",
      x: 0,
      z: 2.23,
      yaw: 180,
      proficiency: "trained",
      actions: [
        {
          name: "look",
          params: {
            target: { type: "site", entity: "ana", site: "face" },
            rise: 0.25,
            hold: 0.3,
            fall: 0.25,
          },
        },
        { name: "gestureNod", params: {} },
        { name: "stand", params: { hold: 2 } },
        {
          name: "handshake",
          params: {
            subject: "ben",
            partner: "ana",
            partnerAction: "mt-shake",
            hand: "right",
            hold: 1.2,
            approach: 0.4,
            release: 0.4,
            outcome: "shake",
            role: "responder",
            meeting: MEETING_SHAKE,
            count: 2,
            cycleSeconds: 0.45,
            amplitude: 0.04,
          },
          anchor: "mt-shake-ben",
          sync: { of: "mt-shake", event: "clasp", align: "clasp" },
        },
        { name: "gestureNod", params: {} },
        {
          name: "highFive",
          params: {
            approach: 0.4,
            hold: 0.2,
            withdraw: 0.35,
            kind: "highFive",
            participants: MEETING_HIGH_FIVE,
            role: "responder",
            width: 0.08,
            at: MEETING_HIGH_FIVE_AT,
          },
          anchor: "mt-highfive-ben",
        },
        { name: "gesture", params: galleryGestureStroke({ kind: "shrug" }) },
        {
          name: "look",
          params: {
            target: { type: "site", entity: "cal", site: "face" },
            cue: "signal",
            rise: 0.3,
            hold: 0.4,
            fall: 0.3,
          },
        },
        { name: "gesture", params: galleryGestureStroke({ kind: "raiseHand" }) },
        { name: "gestureNod", params: {} },
        { name: "gesture", params: galleryGestureStroke({ kind: "shrug" }) },
      ],
    },
    {
      subject: "cal",
      body: "m2",
      x: 2.4,
      z: 0.4,
      yaw: 307,
      proficiency: "trained",
      actions: [
        {
          name: "checkPhone",
          params: {
            approach: 0.45,
            hold: 1.5,
            recover: 0.45,
            hand: "right",
            head: 18,
            target: {
              type: "proportional",
              of: { type: "link", link: "chest" },
              axes: "heading",
              x: { shares: { shoulderHalfWidth: -0.5 } },
              y: { metres: -0.05 },
              z: { shares: { forearm: 0.9 } },
              facing: {
                y: { x: 0, y: 0, z: -1 },
                z: { x: 0, y: 1, z: 0 },
              },
            },
          },
        },
        {
          name: "approach",
          params: { target: at("ben", "face"), at: AutoMovieMotionHumanProxemics.SOCIAL },
        },
        { name: "stand", params: { hold: 3 } },
        {
          name: "gestureWave",
          params: {},
          sync: {
            of: "mt-look",
            event: "start",
            align: "strokeStart",
            offset: -0.2,
          },
        },
        {
          name: "rest",
          params: { left: "side", right: "side", hold: 1.4 },
        },
        { name: "gesturePalmsUp", params: {} },
        { name: "gestureNod", params: {} },
      ],
    },
  ],
  mutuals: [],
};

const FALL: SceneBuild.Composition = {
  version: 3,
  seed: "fall",
  performers: [
    {
      subject: "dee",
      body: "m1",
      x: 0,
      z: 0,
      yaw: 0,
      proficiency: "trained",
      actions: [
        { name: "walk", params: { to: to(0, 1) } },
        // A shove from behind that the feet catch with recovery steps: about
        // 0.75 to 0.9 m/s on either checked body, which carries the
        // extrapolated centre some 0.25 m forward, past what the base
        // absorbs and well inside one step's reach.
        {
          name: "balanceRecovery",
          params: { impulse: { x: 0, y: 0, z: 70 }, wait: 0.2, recover: 1.2 },
        },
        { name: "knockdown", params: { seated: 0.45, roll: 0.65, hold: 1 } },
        {
          name: "getUp",
          params: {
            lead: "right",
            route: [
              { stage: "sit", seconds: 1.2, posture: { both: { hip: 90, knee: 90 } } },
              {
                stage: "squat",
                seconds: 1.2,
                posture: { trunk: { pitch: 30 }, both: { hip: 110, knee: 115 } },
              },
              { stage: "stood", seconds: 1.2, posture: { trunk: { pitch: 0 } } },
            ],
          },
        },
      ],
    },
    {
      subject: "eve",
      body: "f2",
      x: 1.6,
      z: 1.2,
      yaw: 270,
      proficiency: "trained",
      actions: [
        { name: "stand", params: { hold: 1.2 } },
        { name: "brace", params: { kind: "impact", prepare: 0.5, hold: 0.6 } },
        {
          name: "crouch",
          params: {
            depth: { type: "knee", degrees: 75 },
            pitch: 20,
            descend: 0.6,
            hold: 1,
            ascend: 0.6,
          },
        },
        {
          name: "kneel",
          params: {
            kind: "one",
            knee: "right",
            step: 0.5,
            lower: 0.5,
            settle: 0.5,
            hold: 1.2,
            rise: true,
            posture: { left: { hip: 90, knee: 90 }, right: { knee: 90 } },
          },
        },
        {
          name: "touch",
          params: {
            // The palm rests on the hip region's own central site, the point
            // the scene's hip-hold check reads.
            approach: 0.4,
            hold: 1,
            withdraw: 0.4,
            hands: [
              {
                side: "right",
                surface: "palm",
                target: { type: "site", site: "hipRight" },
              },
            ],
          },
        },
        {
          name: "wipe",
          params: {
            on: {
              type: "proportional",
              of: { type: "root" },
              axes: "heading",
              x: { metres: -0.15 },
              y: { metres: 0.85 },
              z: { metres: 0.3 },
            },
            hand: "right",
            count: 2,
            radius: 0.12,
            speed: 0.45,
            approachSeconds: 0.45,
            recoverSeconds: 0.45,
          },
        },
      ],
    },
  ],
  mutuals: [],
};

/** Every site body standing side by side, for the Human page's lineup. */
const LINEUP: SceneBuild.Composition = {
  version: 3,
  seed: "lineup",
  performers: ["f1", "f2", "m1", "m2"].map(
    (body: string, index: number): SceneBuild.Performer => ({
      subject: body,
      body,
      x: (index - 1.5) * 0.9,
      z: 0,
      yaw: 0,
      proficiency: "trained",
      actions: [{ name: "stand", params: { hold: 2 } }],
    }),
  ),
  mutuals: [],
};

/** The everyday scenes master's vocabulary plays. */
export const SCENES_EVERYDAY: readonly IScene[] = [
  {
    id: "meeting",
    title: "Meeting in a square",
    summary:
      "Two friends shake hands and high-five; a third walks over, waves and joins the chat.",
    setting: "everyday",
    cast: [
      { subject: "ana", role: "friend" },
      { subject: "ben", role: "friend" },
      { subject: "cal", role: "passer-by" },
    ],
    composition: MEETING,
    takes: SceneTakes.of(MEETING),
    camera: { view: "three-quarter" },
    needs: [],
    featured: 1,
  },
  {
    id: "fall-and-rise",
    title: "A fall",
    summary:
      "One person staggers, goes down and gets back up; another braces, crouches and kneels, then rises, rests a hand on her hip and wipes down an imagined counter.",
    setting: "everyday",
    cast: [
      { subject: "dee", role: "the one who falls" },
      { subject: "eve", role: "bystander" },
    ],
    composition: FALL,
    takes: SceneTakes.of(FALL),
    camera: { view: "three-quarter" },
    needs: [],
  },
  {
    id: "lineup",
    title: "The site's bodies",
    summary: "Every body the site performs with, standing side by side.",
    setting: "everyday",
    cast: LINEUP.performers.map(
      (performer: SceneBuild.Performer): IScene.ICast => ({
        subject: performer.subject,
        role: performer.body,
      }),
    ),
    composition: LINEUP,
    takes: [{ label: "Standing" }],
    camera: { view: "front" },
    needs: [],
    hidden: true,
  },
];
