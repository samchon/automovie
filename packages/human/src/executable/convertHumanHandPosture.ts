import { AutoMovieGeometryVector3 as V } from "@automovie/geometry";
/**
 * Generate the bind's hand posture from NVIDIA's SOMA-X template rig, the body
 * whose weights the bind carries, and the sizes of its skin the posture's
 * places are shares of.
 *
 * Run
 * `pnpm exec ttsx --no-plugins --noCheck src/executable/convertHumanHandPosture.ts --write`
 * from packages/human. Without `--write` it only reports the angles. The input
 * stays in memory and its pin must match before writing.
 */

import type { IAutoMovieVector3 } from "@automovie/interface";
import { writeFileSync } from "node:fs";

import { HUMAN_SOMA_REVISION } from "./HUMAN_SOMA_REVISION";
import type { IHumanHm08Measure } from "./IHumanHm08Measure";
import type { IHumanSomaRig } from "./IHumanSomaRig";
import { fetchHumanSomaAsset } from "./fetchHumanSomaAsset";
import { measureHumanSomaPalm } from "./measureHumanSomaPalm";
import { readHumanSomaRig } from "./readHumanSomaRig";

async function main(): Promise<void> {
  const rig: IHumanSomaRig = readHumanSomaRig(
    (
      await fetchHumanSomaAsset(
        "SOMA_template_rig.usda",
        "a952cb7bdf4ccd801e355d53122d395b985b69d0d9181439edad5081bb171856",
      )
    ).toString("utf8"),
  );
  const joint = (name: string): IAutoMovieVector3 => {
    const found: IHumanSomaRig.IJoint | undefined =
      rig.joints.find((one) => one.name === `LeftHand${name}`);
    if (!found) throw new Error(`SOMA has no joint LeftHand${name}.`);
    const [x, y, z] = found.position;
    return { x, y, z };
  };
  const between = (from: string, to: string): IAutoMovieVector3 =>
    V.subtract(joint(to), joint(from));

  // The hand's frame is humanHandJointsFrameOf's: from the wrist to the third
  // knuckle, and from the fifth knuckle to the second. The template's palms
  // face down.
  const reach: IAutoMovieVector3 = between("", "Middle2");
  const along: IAutoMovieVector3 = V.normalize(reach);
  const row: IAutoMovieVector3 = between("Pinky2", "Index2");
  const across: IAutoMovieVector3 =
    V.normalize(V.addScaled(row, along, -V.dot(row, along)));
  const normal: IAutoMovieVector3 = V.cross(across, along);
  const palmar: IAutoMovieVector3 = V.scale(normal, normal.y < 0 ? 1 : -1);

  /** Spread toward the thumb and flexion toward the palm, as humanHandJointsProximal turns them. */
  const turnOf = (bone: IAutoMovieVector3): [number, number] => [
    degrees(Math.atan2(V.dot(bone, across), V.dot(bone, along))),
    degrees(Math.asin(V.dot(V.normalize(bone), palmar))),
  ];
  /** Flexion of a bone from the one before it, as turnHumanDigitTowardPalm turns it. */
  const bendOf = (before: IAutoMovieVector3, bone: IAutoMovieVector3): number => {
    const axis: IAutoMovieVector3 = V.normalize(before);
    const bend: IAutoMovieVector3 =
      V.normalize(V.addScaled(palmar, axis, -V.dot(palmar, axis)));
    return degrees(Math.atan2(V.dot(bone, bend), V.dot(bone, axis)));
  };

  const fingers: [number, number, number, number][] =
    ["Index", "Middle", "Ring", "Pinky"].map((name) => {
      const [first, second, third]: IAutoMovieVector3[] = [
        between(`${name}2`, `${name}3`),
        between(`${name}3`, `${name}4`),
        between(`${name}4`, `${name}End`),
      ];
      return [...turnOf(first!), bendOf(first!, second!), bendOf(second!, third!)];
    });
  // The thumb's CMC from the index finger's knuckle: the two rigs place their
  // wrist joints apart, and Human's hand has no metacarpal bases of its own.
  const carpus: IAutoMovieVector3 = between("Index2", "Thumb1");
  const length: number = V.length(reach);
  const posture = {
    fingers: {
      // Each knuckle palmar of knuckle III, per the reach.
      arch: ["Index", "Middle", "Ring", "Pinky"].map((name) =>
        Math.round(1e4 * V.dot(between("Middle2", `${name}2`), palmar) / V.length(reach)) / 1e4),
      proximal: fingers.map(([, flexion]) => flexion),
      spread: fingers.map(([spread]) => spread),
      pip: fingers.map(([, , pip]) => pip),
      dip: fingers.map(([, , , dip]) => dip),
    },
    thumb: {
      base: [along, across, palmar].map((axis) =>
        Math.round(1e4 * V.dot(carpus, axis) / length) / 1e4),
      metacarpal: turnOf(between("Thumb1", "Thumb2")),
      proximal: turnOf(between("Thumb2", "Thumb3")),
      distal: turnOf(between("Thumb3", "ThumbEnd")),
    },
  };
  // The palm's rows are shares of the wrist's girth and the knuckles' box a
  // share of the hand's depth at knuckle III, both read from this rig's skin;
  // their sizes per the reach carry the posture's places into the same shares.
  const section: IHumanHm08Measure = measureHumanSomaPalm(rig).reach as IHumanHm08Measure;
  console.log(JSON.stringify({ ...posture, section }));
  if (!process.argv.includes("--write")) return;
  write("HUMAN_HAND_POSTURE_FINGERS", "IAutoMovieHumanHandFingerPosture",
    "The fingers, index to little: the knuckles' arch per the wrist-to-knuckle-III reach, and the bones in degrees.", posture.fingers);
  write("HUMAN_HAND_POSTURE_THUMB", "IAutoMovieHumanHandThumbPosture",
    "The thumb's CMC from the index finger's knuckle, per distance from the wrist to the third knuckle, and its bones in degrees.",
    posture.thumb);
  write("HUMAN_HAND_POSTURE_SECTION", "IHumanHandPostureSection",
    "The skin's sizes the posture's places are shares of, per the wrist-to-knuckle-III reach: the girth across the forearm at the wrist, which the palm's rows are per, and the whole hand's depth across knuckle III, which the knuckles' box splits.",
    Object.fromEntries(Object.entries(section).map(([key, value]) =>
      [key, Math.round(1e4 * (value as number)) / 1e4])),
    'import type { IHumanHandPostureSection } from "./IHumanHandPostureSection";');
}

function degrees(radians: number): number {
  return Math.round(1800 * radians / Math.PI) / 10;
}

function write(
  name: string,
  type: string,
  doc: string,
  value: Readonly<Record<string, number | number[]>>,
  imports: string = `import type { ${type} } from "@automovie/interface";`,
): void {
  writeFileSync(`src/internal/hand/hand-posture/${name}.ts`, [
    imports,
    "",
    "/**",
    ` * ${doc}`,
    " * NVIDIA SOMA-X, the left hand of assets/SOMA_template_rig.usda in its bind pose.",
    ` * Apache-2.0, revision ${HUMAN_SOMA_REVISION}.`,
    " * Generated by src/executable/convertHumanHandPosture.ts.",
    " */",
    `export const ${name}: ${type} = {`,
    ...Object.entries(value).map(([key, one]) =>
      `  ${key}: ${Array.isArray(one) ? `[${one.join(", ")}]` : one},`),
    "};",
    "",
  ].join("\n"));
}

void main();
