import type { IScene } from "../structures/IScene";
import { StageBuild } from "./StageBuild";

/** The sport scenes of #3392: games, athletics, gymnastics and forms. */
export const SCENES_GAMES: readonly IScene[] = [
  StageBuild.scene(
    {
      id: "tennis-rally",
      title: "Tennis feed",
      summary: "A feeder hand-feeds a ball over the net and the receiver drives it back with a forehand.",
      setting: "sport",
      roles: { ana: "receiver", bea: "feeder" },
      distance: 13.7,
    },
    [
      ...StageBuild.shows("bea", "f-tall", { z: 6, yaw: 180 }, ["throw-object-underarm", "sport-racket-readyPosition"]),
      ...StageBuild.shows("ana", "f-average", {}, ["sport-racket-readyPosition", "sport-racket-splitStep", "sport-racket-tennisForehand", "sport-racket-splitStep"]),
      {
        id: "court-net",
        plays: {
          type: "composition", expects: [],
          composition: {
            performers: [], acts: [], seconds: 1,
            objects: [{ subject: "net", producer: "createTennisNet", x: 0, z: 3, yaw: 0, fixed: true, params: { netDensity: 0.05, mass: 30 } }],
          },
        },
      },
    ],
  ),
  StageBuild.scene(
    {
      id: "at-bat",
      title: "At bat",
      summary: "A pitcher throws overarm to the plate, the batter, set in his stance, swings and drives the ball into the field, the shortstop takes a ground ball, and the catcher holds her crouch behind the plate.",
      setting: "sport",
      roles: { pit: "pitcher", batter: "batter", cat: "catcher", fie: "fielder" },
      view: "side",
    },
    [
      ...StageBuild.shows("pit", "m-tall", { z: 6, yaw: 180 }, ["throw-own-swing"], 1),
      ...StageBuild.shows("batter", "m-average", { x: 1.1, z: 0.7, yaw: 270 }, ["sport-baseball-battingStance", "sport-baseball-hit"]),
      ...StageBuild.shows("cat", "f-average", { z: -0.6 }, ["sport-baseball-catcherCrouch"]),
      ...StageBuild.shows("fie", "f-short", { x: -3, z: 8, yaw: 160 }, ["throw-field-grounder"], 3),
    ],
  ),
  StageBuild.scene(
    {
      id: "volleyball",
      title: "Volleyball rehearsal",
      summary: "Four players rehearse digs, overhead sets, spikes and timed blocks.",
      setting: "sport",
      roles: { v1: "libero", v2: "setter", v3: "hitter", v4: "blocker" },
    },
    [
      ...StageBuild.shows("v1", "f-short", { x: -3.6 }, ["court-ready", "sport-ball-dig", "court-ready", "sport-ball-dig", "gesture-fist-pump"]),
      ...StageBuild.shows("v2", "f-average", { x: -1.2 }, ["court-ready", "sport-ball-volleyballSet", "sport-ball-volleyballSet", "gesture-cheer-bouncing"]),
      ...StageBuild.shows("v3", "m-tall", { x: 1.2 }, ["court-ready", "sport-ball-volleyballSpike", "sport-ball-volleyballServe", "gesture-fist-pump"]),
      ...StageBuild.shows("v4", "m-long-armed", { x: 3.6 }, ["court-ready", "sport-ball-volleyballBlock", "sport-ball-volleyballBlock", "rest-hands-on-hips-assertive"]),
    ],
  ),
  StageBuild.scene(
    {
      id: "penalty",
      title: "Penalty",
      summary: "A kicker scores past a keeper who dives the wrong way; a defender slides in late.",
      setting: "sport",
      roles: { kic: "kicker", kee: "goalkeeper", def: "defender" },
    },
    [
      ...StageBuild.shows("kic", "m-average", { z: 1 }, ["rest-hands-on-hips-assertive", "sport-kick-ball", "gesture-fist-pump"]),
      ...StageBuild.shows("kee", "m-tall", { z: 11, yaw: 180 }, ["court-ready", "sport-keeper-dive-left"]),
      ...StageBuild.shows("def", "f-average", { x: 3, z: 3 }, ["rest-hands-on-hips-assertive", "sport-sliding-tackle"]),
    ],
  ),
  StageBuild.scene(
    {
      id: "golf",
      title: "Golf",
      summary: "One golfer addresses the ball and drives it down the fairway; another crouches to read the green and holes her putt.",
      setting: "sport",
      roles: { g1: "golfer", g2: "golfer" },
    },
    [
      ...StageBuild.shows("g1", "m-average", { x: -2 }, ["sport-racket-golfAddress", "sport-golf-drive"]),
      ...StageBuild.shows("g2", "f-average", { x: 2 }, ["crouch-full", "sport-golf-putt"]),
    ],
  ),
  StageBuild.scene(
    {
      id: "gymnastics-hall",
      title: "Gymnastics hall",
      summary: "Three gymnasts tumble: cartwheels and handsprings, rolls and a handstand, leaps and saltos.",
      setting: "sport",
      roles: { g1: "gymnast", g2: "gymnast", g3: "gymnast" },
      view: "side",
    },
    [
      ...StageBuild.shows("g1", "f-small", { x: -3, z: -3 }, ["tumbling-cartwheel-left-f-small", "tumbling-round-off-left", "tumbling-front-handspring-left", "gesture-cheer-bouncing"]),
      ...StageBuild.shows("g2", "f-average", { z: -3 }, ["floor-forward-roll", "floor-backward-roll", "gymnastics-handstand", "gesture-cheer-bouncing"]),
      ...StageBuild.shows("g3", "m-tall", { x: 3, z: -3 }, ["jump-forward", "gymnastics-salto-front", "gymnastics-salto-back", "tumbling-cartwheel-right-m-tall", "gesture-cheer-bouncing"]),
    ],
  ),
  StageBuild.scene(
    {
      id: "high-jump",
      title: "High jump and sprint",
      summary: "A jumper warms up and clears the bar with a Fosbury flop; a sprinter dashes and celebrates.",
      setting: "sport",
      roles: { hj: "high jumper", pv: "sprinter" },
    },
    [
      ...StageBuild.shows("hj", "f-tall-light", { x: -2.5 }, ["exercise-row-legSwings-right", "exercise-row-armCircles", "sport-high-jump"]),
      ...StageBuild.shows("pv", "m-muscular", { x: 2.5, z: -4 }, ["exercise-row-armCircles", "sport-sprint-start", "gait-run-sprint", "gesture-fist-pump"]),
    ],
  ),
  StageBuild.scene(
    {
      id: "relay",
      title: "Relay",
      summary: "Runners pass a baton down the track in three exchanges, one after the other, and the anchor celebrates at its end.",
      setting: "sport",
      roles: { first: "first exchange", second: "second exchange", third: "third exchange", anchor: "anchor" },
      view: "side",
    },
    [
      ...StageBuild.shows("first", "m-average", { x: -20, yaw: 90 }, ["sport-relay-pass-baton"]),
      ...StageBuild.shows("second", "f-average", { x: 0, yaw: 90 }, ["sport-relay-pass-baton"], 3),
      ...StageBuild.shows("third", "m-lean-muscular", { x: 20, yaw: 90 }, ["sport-relay-pass-baton"], 6),
      ...StageBuild.shows("anchor", "f-lean-muscular", { x: 40, z: 1, yaw: 90 }, ["gesture-fist-pump", "gesture-cheer-bouncing"], 9),
    ],
  ),
  StageBuild.scene(
    {
      id: "victory-lap",
      title: "Victory lap",
      summary: "The winner celebrates and bumps fists with the runner-up, and a friend lays a hand on his shoulder; the third applauds.",
      setting: "sport",
      roles: { w1: "winner", w3: "third" },
    },
    [
      StageBuild.walks("w1", { w1: { person: "m-average", from: { z: -4 }, to: [{ z: 0 }], pace: "hurry" } }),
      ...StageBuild.shows("w1", "m-average", {}, ["gesture-fist-pump", "gesture-cheer-bouncing", "social-fistBump", "social-firmPress", "gesture-wave-friendly"]),
      ...StageBuild.shows("w3", "m-tall", { x: -1.6, z: 0.4, yaw: 90 }, ["rest-behind-head", "gesture-clap-enthusiastic", "rest-hands-on-hips-assertive", "gesture-thumbs-up", "gesture-clap-enthusiastic"]),
    ],
  ),
  StageBuild.scene(
    {
      id: "ball-yard",
      title: "Ball yard",
      summary: "One pair throws a ball overarm and catches it, another passes from the chest and catches, and a kicker cheers his second kick.",
      setting: "sport",
      roles: { th: "thrower", ca: "passer", ki: "kicker" },
    },
    [
      ...StageBuild.shows("th", "m-average", { x: -2.4 }, ["throw-overarm", "gesture-beckon-headJerk", "aerial-jump-up", "gesture-fist-pump"]),
      ...StageBuild.shows("ca", "f-average", {}, ["throw-catch-paired", "gesture-clap-enthusiastic", "aerial-jump-up", "rest-hands-on-hips-assertive"]),
      ...StageBuild.shows("ki", "m-tall", { x: 2.4 }, ["sport-kick-ball", "gesture-beckon-headJerk", "sport-kick-ball", "gesture-cheer-bouncing"]),
    ],
  ),
  StageBuild.scene(
    {
      id: "martial-forms",
      title: "Martial arts forms",
      summary: "Three students run punches, blocks and stances in different orders, and each ends with a bow.",
      setting: "sport",
      roles: { k1: "student", k2: "student", k3: "student" },
    },
    [
      ...StageBuild.shows("k1", "m-average", { x: -1.6 }, ["martial-horse-stance", "martial-choku-zuki", "martial-front-stance", "exercise-row-lowBlock-left", "exercise-row-risingBlock-left", "gesture-bow-polite"]),
      ...StageBuild.shows("k2", "f-average", {}, ["martial-front-stance", "exercise-row-lowBlock-right", "exercise-row-risingBlock-right", "martial-horse-stance", "martial-choku-zuki", "gesture-bow-polite"]),
      ...StageBuild.shows("k3", "m-short-heavy", { x: 1.6 }, ["martial-tai-chi-transfer", "martial-tai-chi-push", "gesture-bow-polite"]),
    ],
  ),
  StageBuild.scene(
    {
      id: "throwing-circle",
      title: "Throwing circle",
      summary: "A hammer thrower loosens the arms, rehearses a turn, throws the hammer and pumps a fist.",
      setting: "sport",
      roles: { thr: "hammer thrower" },
    },
    StageBuild.shows("thr", "m-tall-heavy", {}, ["exercise-row-armCircles", "sport-hammer-turn", "sport-hammer-throw", "gesture-fist-pump"]),
  ),
];
