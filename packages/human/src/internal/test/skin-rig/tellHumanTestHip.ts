import type { IHumanTestBody } from "./IHumanTestBody";
import type { IHumanTestHip } from "./IHumanTestHip";

/** Write down what a hip was asked for, what it has and how it runs. */
export function tellHumanTestHip({ joints, body, sketches, notes }: IHumanTestBody, { seat, sizes, highHip, turns, course }: IHumanTestHip): string {
  const list = (values: readonly number[]): string => values.map((value) => value.toFixed(1)).join(" ");
  const { hipCircumference, hipBreadth, buttockDepth, buttockHeight, highHipCircumference } = body;
  return [
    `seat asked ${list([buttockHeight])}, drawn ${list([seat])}`,
    `girth, breadth, depth asked ${list([hipCircumference, hipBreadth, buttockDepth])}, drawn ${list(sizes)}`,
    `high hip asked ${highHipCircumference === undefined ? "-" : list([highHipCircumference])}, drawn ${list([highHip])}`,
    `sharpest turns ${turns.map(({ line, level, change }) => `${change.toFixed(3)} at ${level.toFixed(0)} (${line})`).join(", ")}`,
    `trunk ends at ${list([Math.min(...sketches.trunk!.rows.flat().map(([, y]) => y))])}, crotch at ${list([joints.leftFoot![1] + body.inseam])}`,
    `round the seat from behind over the left side ${list(sketches.trunk!.rows.reduce((near, row) => (Math.abs(row[0]![1] - buttockHeight) < Math.abs(near[0]![1] - buttockHeight) ? row : near))
      .slice(0, 37).filter((_, i) => i % 3 === 0).flatMap(([x, , z]) => [x, z]))}`,
    "level: girth breadth depth back front, thigh over trunk from behind to the front",
    ...[...course].reverse().map(({ level, sizes: own, back, front, over }) => `${level.toFixed(0)}: ${list([...own, back, front])}, ${list(over)}`),
    ...notes.filter(({ detail }) => /hip|buttock|thigh|outer side|median/iu.test(detail)).map(({ node, detail }) => `${node}: ${detail}`),
  ].join("\n");
}
