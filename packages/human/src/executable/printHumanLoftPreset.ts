import { HUMAN_LOFT_PRESET } from "../internal/profile-loft/HUMAN_LOFT_PRESET";
import type { IHumanLoftPart } from "../internal/profile-loft/IHumanLoftPart";
import { simplifyHumanLoftPreset } from "../internal/profile-loft/simplifyHumanLoftPreset";

/**
 * Print the parts of the loft preset with the fewest sketches and points that
 * hold their curves, as the values of their files. Part names limit the output.
 * A number among them is the allowed deviation in cells of each part.
 */
const given: readonly string[] = process.argv.slice(2);
const wanted: readonly string[] = given.filter((word) => !(Number(word) > 0));
const deviation: number | undefined = given.map(Number).find((value) => value > 0);
for (const [name, part] of Object.entries(simplifyHumanLoftPreset(HUMAN_LOFT_PRESET, deviation))) {
  if (wanted.length && !wanted.includes(name)) continue;
  const drawn: IHumanLoftPart = HUMAN_LOFT_PRESET.parts[name]!;
  console.log(`// ${name}: ${describe(drawn)} -> ${describe(part)}`);
  console.log(write(part));
}

function describe({ profiles }: IHumanLoftPart): string {
  return `${profiles.length} sketches of ${profiles[0]!.points.length} points`;
}

function write({ corners, profiles }: IHumanLoftPart): string {
  // Points of one sketch may stand a tenth of a millimetre apart. Rounding turns
  // the curve between them, so it has to stay far below that way in every part.
  const round = (value: number): number => Math.round(value * 100) / 100 + 0;
  return [
    ...(corners ? [`  corners: ${JSON.stringify(corners)},`] : []),
    "  profiles: [",
    ...profiles.flatMap(({ plane, points, vermilion }) => [
      "    {",
      ...(vermilion ? [`      vermilion: [${vermilion.join(", ")}],`] : []),
      `      plane: ${JSON.stringify(plane).replace(/"(\w+)":/g, " $1: ").replace(/,(?=\S)/g, ", ").replace(/}$/, " }")},`,
      "      points: [",
      ...wrap(points.map((point) => `[${point.map((value = 0) => round(value)).join(", ")}],`)),
      "      ],",
      "    },",
    ]),
    "  ],",
  ].join("\n");
}

function wrap(words: readonly string[]): string[] {
  const lines: string[] = [];
  for (const word of words) {
    const last: string | undefined = lines.at(-1);
    if (last !== undefined && last.length + word.length < 110) lines[lines.length - 1] = `${last} ${word}`;
    else lines.push(`        ${word}`);
  }
  return lines;
}
