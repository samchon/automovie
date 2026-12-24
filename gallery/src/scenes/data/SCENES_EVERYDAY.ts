import type { IAutoMovieMotionHumanMeeting } from "@automovie/interface";
import { AutoMovieMotionHumanMeeting, AutoMovieMotionHumanProxemics } from "@automovie/motions";

import type { IScene } from "../structures/IScene";
import { SceneBuild } from "./SceneBuild";
import { SceneTakes } from "./SceneTakes";
import { StageBuild } from "./StageBuild";
import { SCENE_GESTURES } from "./SCENE_GESTURES";

const { at, to }: typeof SceneBuild = SceneBuild;

const MEETING_SHAKE: IAutoMovieMotionHumanMeeting.IShared =
  AutoMovieMotionHumanMeeting.share({
    kind: "handshake",
    width: 0.08,
    dwell: 1.2,
    placement: { height: "waist", facing: "medial" },
    roles: [
      { name: "initiator", subject: "ana", side: "right" },
      { name: "responder", subject: "ben", side: "right" },
    ],
  });

const MEETING_HIGH_FIVE = [
  { performer: "ana", action: "mt-highfive-ana", role: "initiator", side: "right" },
  { performer: "ben", action: "mt-highfive-ben", role: "responder", side: "right" },
] as const;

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
        { name: "palmsUp", params: SCENE_GESTURES.palmsUp },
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
        { name: "wave", params: SCENE_GESTURES.wave },
        { name: "nod", params: SCENE_GESTURES.nod },
        { name: "palmsUp", params: SCENE_GESTURES.palmsUp },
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
        { name: "nod", params: SCENE_GESTURES.nod },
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
          sync: { of: "mt-shake", event: "start" },
        },
        { name: "nod", params: SCENE_GESTURES.nod },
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
          },
          anchor: "mt-highfive-ben",
        },
        { name: "shrug", params: SCENE_GESTURES.shrug },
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
        { name: "raiseHand", params: SCENE_GESTURES.raiseHand },
        { name: "nod", params: SCENE_GESTURES.nod },
        { name: "shrug", params: SCENE_GESTURES.shrug },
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
              y: { shares: { upperArm: -0.15 } },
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
          name: "wave", params: SCENE_GESTURES.wave,
          sync: {
            of: "mt-look",
            event: "start",
            align: "stroke",
            offset: -0.2,
          },
        },
        {
          name: "rest",
          params: { left: "side", right: "side", hold: 1.4 },
        },
        { name: "palmsUp", params: SCENE_GESTURES.palmsUp },
        { name: "nod", params: SCENE_GESTURES.nod },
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
  StageBuild.scene(
    {
      id: "fall-and-rise",
      title: "A fall",
      summary: "One person staggers, goes down and gets back up; another crouches, kneels, rises, puts her hands on her hips and wipes down a counter.",
      setting: "everyday",
      roles: { dee: "the one who falls", eve: "bystander" },
    },
    [
      ...StageBuild.shows("dee", "m-average", { x: -1 }, ["reaction-stagger-ahead", "floor-get-up"]),
      ...StageBuild.shows("eve", "f-average", { x: 1 }, ["crouch-full", "transition-kneel-briefly", "rest-hands-on-hips-assertive", "surface-wipe-counter"]),
    ],
  ),
  {
    id: "lineup",
    title: "The site's bodies",
    summary: "Every body the site performs with, standing side by side.",
    setting: "everyday",
    cast: LINEUP.performers.map(
      (performer: SceneBuild.Performer): IScene.ICast => ({
        subject: performer.subject,
        role: performer.subject,
      }),
    ),
    composition: LINEUP,
    takes: [{ label: "Standing" }],
    camera: { view: "front" },
    needs: [],
    hidden: true,
  },
];
