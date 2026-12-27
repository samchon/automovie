import type { IHumanTestBody } from "./IHumanTestBody";
import type { IHumanTestLeg } from "./IHumanTestLeg";

/** Levels between the ankle and the fold of the buttock that the table shows. */
const SHOWN: number = 25;

/** Write down what a leg was asked for, what it has and how it runs. */
export function tellHumanTestLeg({ joints, body, notes }: IHumanTestBody, { sections, sizes, turns }: IHumanTestLeg): string {
  const round = (value: number): string => value.toFixed(1);
  const at = (name: string): string => joints[name]!.map(round).join(" ");
  return [
    `hip ${at("leftUpperLeg")}, knee ${at("leftLowerLeg")}, ankle ${at("leftFoot")}, fold of the buttock ${round(body.glutealFurrowHeight)}, kneecap ${round(body.midpatellaHeight)}`,
    ...sizes.map(({ name, asked, drawn }) => `${name} asked ${round(asked)}, drawn ${round(drawn)}, off ${round(drawn - asked)}`),
    ...Object.entries(turns).map(([line, own]) => `turns ${line}: ${own.map(({ level, change }) => `${change.toFixed(3)} at ${level.toFixed(0)}`).join(", ")}`),
    "level: girth outside inside front back",
    ...Array.from({ length: SHOWN }, (_, i) => sections[Math.round((sections.length - 1) * (1 - i / (SHOWN - 1)))]!)
      .map(({ level, girth, outside, inside, front, back }) => `${level.toFixed(0)}: ${[girth, outside, inside, front, back].map(round).join(" ")}`),
    ...notes.filter(({ node }) => node.startsWith("leg")).map(({ node, detail }) => `${node}: ${detail}`),
  ].join("\n");
}
