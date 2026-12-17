/**
 * Generate the body weight template from NVIDIA's SOMA-X template rig.
 *
 * Run `node src/executable/convertHumanSomaWeights.ts --write` from
 * packages/human. Without `--write` it only reports the counts. The input stays in memory and its pin must match before writing.
 *
 * Follows `soma/io.py` `_load_rig_from_usd_stage`: USD matrices are row-major
 * with the translation in the last row, the mesh's own joint list maps its
 * indices onto the skeleton's, and duplicate influences add.
 */
import type {
  AutoMovieHumanoidBone,
  AutoMovieSkinJoint,
  AutoMovieVector3Tuple,
} from "@automovie/interface";
import { createHash } from "node:crypto";
import { writeFileSync } from "node:fs";

import type { IHumanBodyWeightSource } from "../internal/body-weights/IHumanBodyWeightSource";

const REVISION: string = "01ab5b5c0876058bd27d34b1607d74b2e55e0cf4";
const RIG: string = `https://media.githubusercontent.com/media/NVlabs/SOMA-X/${REVISION}/assets/SOMA_template_rig.usda`;
const SHA: string =
  "a952cb7bdf4ccd801e355d53122d395b985b69d0d9181439edad5081bb171856";

async function main(): Promise<void> {
  const response: Response = await fetch(RIG);
  if (!response.ok) throw new Error(`The SOMA rig returned ${response.status}`);
  const bytes: Buffer = Buffer.from(await response.arrayBuffer());
  if (createHash("sha256").update(bytes).digest("hex") !== SHA)
    throw new Error("Unexpected SOMA rig bytes.");
  const stage: string = bytes.toString("utf8");

  /** The bracketed value of the first attribute of this name after `from`. */
  function value(name: string, from: number, to: number): string {
    const at: number = stage.indexOf(`${name} = [`, from);
    if (at < 0 || at >= to) throw new Error(`The SOMA rig lacks ${name}.`);
    const open: number = stage.indexOf("[", at + name.length);
    return stage.slice(open + 1, stage.indexOf("]", open));
  }
  const numbers = (text: string): number[] =>
    (text.match(/-?\d+(?:\.\d+)?(?:e[-+]?\d+)?/gu) ?? []).map(Number);
  const tokens = (text: string): string[] =>
    [...text.matchAll(/"([^"]+)"/gu)].map(
      (m: RegExpMatchArray): string => m[1]!,
    );

  const skeletonAt: number = stage.search(/def Skeleton "/u);
  if (skeletonAt < 0) throw new Error("The SOMA rig lacks a skeleton.");
  const paths: string[] = tokens(
    value("uniform token[] joints", skeletonAt, stage.length),
  );
  const bind: number[] = numbers(
    value("uniform matrix4d[] bindTransforms", skeletonAt, stage.length),
  );
  if (bind.length !== 16 * paths.length)
    throw new Error("SOMA joints and bind transforms differ in count.");
  const names: string[] = paths.map(
    (path: string): string => path.slice(path.lastIndexOf("/") + 1),
  );

  const meshAt: number = stage.indexOf('def Mesh "c_skin_mid"');
  if (meshAt < 0) throw new Error("The SOMA rig lacks c_skin_mid.");
  const next: number = stage.indexOf("def Mesh ", meshAt + 1);
  const meshEnd: number = next < 0 ? stage.length : next;
  const points: number[] = numbers(
    value("point3f[] points", meshAt, meshEnd),
  );
  const faces: number[] = numbers(
    value("int[] faceVertexIndices", meshAt, meshEnd),
  );
  const sides: number[] = numbers(
    value("int[] faceVertexCounts", meshAt, meshEnd),
  );
  const influences: number[] = numbers(
    value("int[] primvars:skel:jointIndices", meshAt, meshEnd),
  );
  const shares: number[] = numbers(
    value("float[] primvars:skel:jointWeights", meshAt, meshEnd),
  );
  const bound: string[] = tokens(
    value("uniform token[] skel:joints", meshAt, meshEnd),
  ).map((path: string): string => path.slice(path.lastIndexOf("/") + 1));
  const count: number = points.length / 3;
  const width: number = influences.length / count;
  if (!Number.isInteger(width) || shares.length !== influences.length)
    throw new Error("SOMA skinning arrays differ in shape.");

  // SOMA centimetres, +X left, +Y up, +Z forward.
  const turn = (
    x: number,
    y: number,
    z: number,
  ): AutoMovieVector3Tuple => [z / 100, y / 100, -x / 100];
  const joints: Map<string, AutoMovieSkinJoint> = mapJoints();
  const landmarks: IHumanBodyWeightSource["landmarks"] = {};
  names.forEach((name: string, i: number): void => {
    const bone: AutoMovieSkinJoint | undefined = joints.get(name);
    if (bone === undefined || !ANCHORS.has(name)) return;
    landmarks[bone as AutoMovieHumanoidBone] = turn(
      bind[16 * i + 12]!,
      bind[16 * i + 13]!,
      bind[16 * i + 14]!,
    );
  });
  const palette: AutoMovieSkinJoint[] = [...new Set(joints.values())];
  const positions: number[] = [];
  for (let i: number = 0; i < points.length; i += 3)
    positions.push(...turn(points[i]!, points[i + 1]!, points[i + 2]!));
  const indices: number[] = [];
  let cursor: number = 0;
  for (const side of sides) {
    for (let i: number = 2; i < side; ++i)
      indices.push(
        faces[cursor]!,
        faces[cursor + i - 1]!,
        faces[cursor + i]!,
      );
    cursor += side;
  }
  const starts: number[] = [0];
  const slots: number[] = [];
  const weights: number[] = [];
  for (let v: number = 0; v < count; ++v) {
    const row: Map<number, number> = new Map();
    for (let k: number = width * v; k < width * (v + 1); ++k) {
      const weight: number = shares[k]!;
      if (weight <= 0) continue;
      const bone: AutoMovieSkinJoint | undefined = joints.get(
        bound[influences[k]!]!,
      );
      if (bone === undefined)
        throw new Error(`Unmapped SOMA joint ${bound[influences[k]!]}.`);
      const slot: number = palette.indexOf(bone);
      row.set(slot, (row.get(slot) ?? 0) + weight);
    }
    if (row.size === 0) throw new Error("SOMA vertex without a binding.");
    for (const [slot, weight] of row) {
      slots.push(slot);
      weights.push(weight);
    }
    starts.push(slots.length);
  }
  const base64 = (data: Float32Array | Uint16Array | Uint32Array): string =>
    Buffer.from(data.buffer).toString("base64");
  const data: IHumanBodyWeightSource = {
    landmarks,
    palette,
    positions: base64(new Float32Array(positions)),
    indices: base64(new Uint16Array(indices)),
    starts: base64(new Uint32Array(starts)),
    slots: Buffer.from(slots).toString("base64"),
    weights: base64(new Float32Array(weights)),
  };
  const module: string = [
    'import type { IHumanBodyWeightSource } from "./IHumanBodyWeightSource";',
    "",
    "/**",
    " * NVIDIA SOMA-X, assets/SOMA_template_rig.usda, mesh c_skin_mid with its",
    " * twist joints.",
    ` * Apache-2.0, revision ${REVISION}.`,
    " * Copyright (c) 2026 NVIDIA CORPORATION & AFFILIATES. See NOTICE.",
    " * Generated by src/executable/convertHumanSomaWeights.ts.",
    " */",
    `export const HUMAN_BODY_WEIGHTS_SOMA: IHumanBodyWeightSource = ${JSON.stringify(data, null, 2)};`,
    "",
  ].join("\n");
  if (process.argv.includes("--write"))
    writeFileSync("src/internal/body-weights/HUMAN_BODY_WEIGHTS_SOMA.ts", module);
  console.log(
    `${names.length} joints, ${count} vertices, ${indices.length / 3} triangles, ${weights.length} weights, ${Buffer.byteLength(module)} module bytes`,
  );
  const mass: number[] = palette.map((): number => 0);
  slots.forEach((slot: number, k: number): void => {
    mass[slot] = mass[slot]! + weights[k]!;
  });
  for (const [slot, sum] of mass.entries())
    console.log(`${palette[slot]}: ${sum.toFixed(1)} vertices`);
}

/** SOMA joints whose bind places register the template. */
const ANCHORS: Set<string> = new Set([
  "Hips", "Spine1", "Spine2", "Chest", "Neck1", "Head",
  ...["Left", "Right"].flatMap((side: string): string[] => [
    ...["Shoulder", "Arm", "ForeArm", "Hand", "Leg", "Shin", "Foot", "ToeBase"],
    ...["Thumb1", "Thumb2", "Thumb3"].map((x: string): string => "Hand" + x),
    ...["Index", "Middle", "Ring", "Pinky"].flatMap((x: string): string[] =>
      [2, 3, 4].map((i: number): string => `Hand${x}${i}`),
    ),
  ].map((name: string): string => side + name)),
]);

/** SOMA's joint names and the joints of ours that carry them. */
function mapJoints(): Map<string, AutoMovieSkinJoint> {
  const joints: Map<string, AutoMovieSkinJoint> = new Map([
    ["Root", "hips"],
    ["Hips", "hips"],
    ["Spine1", "spine"],
    ["Spine2", "chest"],
    ["Chest", "upperChest"],
    ["Neck1", "neck"],
    ["Neck2", "neck"],
    // Facial controls belong to the independently registered face.
    ...["Head", "HeadEnd", "Jaw", "LeftEye", "RightEye"].map(
      (name: string): [string, AutoMovieSkinJoint] => [name, "head"],
    ),
  ] satisfies [string, AutoMovieSkinJoint][]);
  for (const [prefix, side] of [["Left", "left"], ["Right", "right"]] as const) {
    const set = (name: string, bone: string): void => {
      joints.set(prefix + name, `${side}${bone}` as AutoMovieSkinJoint);
    };
    set("Shoulder", "Shoulder");
    for (const [name, bone] of [
      ["Arm", "UpperArm"],
      ["ForeArm", "LowerArm"],
      ["Leg", "UpperLeg"],
      ["Shin", "LowerLeg"],
    ] as const) {
      set(name, bone);
      for (const i of [1, 2, 3, 4]) set(`${name}Twist${i}`, `${bone}Twist${i}`);
    }
    set("Hand", "Hand");
    set("Foot", "Foot");
    set("ToeBase", "Toes");
    set("ToeEnd", "Toes");
    for (const [i, part] of ["Metacarpal", "Proximal", "Distal"].entries())
      set(`HandThumb${i + 1}`, `Thumb${part}`);
    set("HandThumbEnd", "ThumbDistal");
    for (const [name, finger] of [
      ["Index", "Index"],
      ["Middle", "Middle"],
      ["Ring", "Ring"],
      ["Pinky", "Little"],
    ] as const) {
      // Joint 1 is the metacarpal's, which a Human's hand carries whole.
      set(`Hand${name}1`, "Hand");
      for (const [i, part] of ["Proximal", "Intermediate", "Distal"].entries())
        set(`Hand${name}${i + 2}`, finger + part);
      set(`Hand${name}End`, `${finger}Distal`);
    }
  }
  return joints;
}

void main();
