import type { IScene } from "../structures/IScene";
import { StageBuild } from "./StageBuild";

/** The sport scenes of football, basketball, gymnastics and swimming. */
export const SCENES_FIELD: readonly IScene[] = [
  StageBuild.scene(
    {
      id: "shoot-around",
      title: "Shoot-around",
      summary: "A guard passes from the chest and holds her hands up against a shot, and a forward gets ready and shoots at the rim.",
      setting: "sport",
      roles: { eli: "guard", fen: "forward" },
    },
    [
      ...StageBuild.shows("eli", "f-tall", { x: -1 }, ["gesture-clap-enthusiastic", "court-chest-pass", "court-guard", "court-high-hand-contest", "head-gesture-shake-left"]),
      ...StageBuild.shows("fen", "m-average", { x: 1.6, z: 2 }, ["gesture-raise-classroom", "court-ready", "sport-ball-setShot", "gesture-fist-pump"]),
    ],
  ),
  StageBuild.scene(
    {
      id: "five-a-side",
      title: "Throw-in and goal",
      summary: "A throw-in is headed on and trapped with chest and thigh, and the striker shoots past a diving keeper.",
      setting: "sport",
      roles: { ali: "winger", bea: "midfielder", cyr: "striker", dag: "goalkeeper" },
    },
    [
      StageBuild.walks("ali", { ali: { person: "m-average", from: { x: -3, z: -3 }, to: [{ x: -3, yaw: 90 }], pace: "hurry" } }),
      ...StageBuild.shows("ali", "m-average", { x: -3, yaw: 90 }, ["sport-ball-throwIn-ball", "gesture-cheer-bouncing"]),
      ...StageBuild.shows("bea", "f-average", { yaw: 315 }, ["gesture-raise-classroom", "sport-header", "gesture-cheer-bouncing"]),
      ...StageBuild.shows("cyr", "m-tall", { z: 3, yaw: 180 }, ["gesture-raise-classroom", "sport-chest-trap", "sport-thigh-trap"]),
      ...StageBuild.shows("cyr", "m-tall", { z: 3 }, ["sport-kick-ball", "gesture-fist-pump"]),
      ...StageBuild.shows("dag", "m-long-armed", { z: 11, yaw: 180 }, ["gesture-clap-enthusiastic", "gesture-point", "court-ready", "sport-keeper-dive-left"]),
    ],
  ),
  StageBuild.scene(
    {
      id: "vault-hall",
      title: "Vault hall",
      summary: "One gymnast tumbles a floor line; the other vaults the box twice onto a mat.",
      setting: "sport",
      roles: { eun: "gymnast", flo: "gymnast" },
      view: "side",
    },
    [
      ...StageBuild.shows("eun", "f-small", { x: -2.5, z: -3.5 }, ["gesture-raise-classroom", "tumbling-one-after-another", "tumbling-front-handspring-right", "gymnastics-handstand", "gesture-cheer-bouncing"]),
      ...StageBuild.shows("flo", "f-average", { x: 2.5, z: -3.5 }, ["gesture-raise-classroom", "tumbling-handspring-vault", "tumbling-handspring-vault", "gesture-raise-classroom"]),
    ],
  ),
  StageBuild.scene(
    {
      id: "swim-strokes",
      title: "Swim strokes",
      summary: "Five swimmers switch between breaststroke, butterfly, crawl, treading water and floating.",
      setting: "sport",
      roles: { hed: "swimmer", ivo: "swimmer", jul: "swimmer", kip: "swimmer", lum: "swimmer" },
    },
    ([
      ["hed", "f-average", ["swim-immersed-breaststroke", "swim-treadWater", "swim-butterfly"]],
      ["ivo", "m-tall", ["swim-butterfly", "swim-treadWater", "swim-frontCrawl"]],
      ["jul", "f-short", ["swim-immersed-breaststroke", "swim-floating", "swim-treadWater"]],
      ["kip", "m-average", ["swim-frontCrawl", "swim-treadWater", "swim-butterfly"]],
      ["lum", "f-tall-light", ["swim-frontCrawl", "swim-floating", "swim-frontCrawl"]],
    ] as const).flatMap(([player, person, names], lane) => StageBuild.shows(player, person, { x: 2.4 * (lane - 2), z: -4.5 }, names)),
  ),
];
