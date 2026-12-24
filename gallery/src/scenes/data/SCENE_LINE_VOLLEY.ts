import type { IScene } from "../structures/IScene";
import type { IScenePart } from "../structures/IScenePart";
import { StageBuild } from "./StageBuild";

const { scene, shows }: typeof StageBuild = StageBuild;

/** A soldier of a line: who, where along the line, how late on the word, and whether the cap fails. */
type ISoldier = readonly [person: string, x: number, late: number, misfires?: true];

/** Together to within a tenth of a second. */
const ELITE: readonly ISoldier[] = [["m-average", 1, 0], ["m-tall", 1.8, 0.05], ["m-muscular", 2.6, 0.02], ["m-tall-light", 3.4, 0.08], ["m-broad", 4.2, 0.04]];

/** Ragged by up to a second, with two caps that fail. */
const MILITIA: readonly ISoldier[] = [["m-short", -1, 0.45], ["m-heavy", -1.8, 0.1, true], ["m-light", -2.6, 0.95], ["m-short-heavy", -3.4, 0.3], ["m-unmuscular", -4.2, 0.7, true]];

/** Two halves of a line that fire on one word. */
export const SCENE_LINE_VOLLEY: IScene = scene(
  {
    id: "line-volley",
    title: "Line volley, elite against militia",
    summary: "To the drum and the hand of an officer a line makes ready and fires: tight for the elite, ragged for the militia, two of whose caps fail.",
    setting: "troops",
    roles: { officer: "officer", drummer: "drummer" },
  },
  [
    ...shows("officer", "m-average", { x: -5.6, z: 1 }, ["gesture-raise-classroom", "gesture-point"]),
    ...shows("drummer", "m-short-light", { x: 5.6, z: 1 }, ["percussion-side-drum"]),
    ...[...ELITE, ...MILITIA].flatMap(([person, x, late, misfires], index): readonly IScenePart[] =>
      shows(`soldier ${index + 1}`, person, { x }, ["rifle-make-ready", misfires === true ? "rifle-misfire" : "rifle-fire"], late)),
  ],
);
