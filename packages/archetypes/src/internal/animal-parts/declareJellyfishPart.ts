import type {
  IAutoMoviePartAssembly,
  IAutoMoviePartAxis,
  IAutoMoviePartFixed,
  IAutoMoviePartLeaf,
  IAutoMoviePartUse,
} from "@automovie/interface";

import { builtCount } from "../authored-measures/builtCount";
import { scaled } from "../authored-measures/scaled";
import { turnedForm } from "../detail-forms/turnedForm";
import { JELLYFISH_COLORS } from "../jellyfish-geometry/JELLYFISH_COLORS";
import { PART_FRAMES } from "../part-templates/PART_FRAMES";
import { statedCounts } from "../part-templates/statedCounts";
import { partPort } from "../part-templates/partPort";
import { AutoMovieArchetypePart as A } from "../../models/core/AutoMovieArchetypePart";
import type { PartMeasure } from "./PartMeasure";

/**
 * Pure declarative jellyfish assembly with a pulsing domed bell, contraction channel,
 * radially distributed tentacles, and trailing oral arms.
 */
export function declareJellyfishPart(input: {
  readonly bellDiameter?: PartMeasure;
  readonly bellHeight?: PartMeasure;
  readonly bellWall?: PartMeasure;
  readonly tentacleLength?: PartMeasure;
  readonly tentacles?: number;
  readonly tentacleLinks?: number;
  readonly arms?: number;
  readonly armLinks?: number;
  readonly massKg?: number;
  readonly material?: string;
  readonly drawing?: IAutoMoviePartLeaf["drawing"];
} = {}): IAutoMoviePartAssembly {
  const bellDiameter = input.bellDiameter ?? 0.2;
  const bellHeight = input.bellHeight ?? 0.12;
  const bellWall = input.bellWall ?? 0.012;
  const tentacleLength = input.tentacleLength ?? 0.45;
  const counts = {
    tentacles: { count: input.tentacles ?? 8, least: 0, reason: "A bell can lack tentacles." },
    tentacleLinks: { count: input.tentacleLinks ?? 3, least: 1, reason: "A tentacle needs a link." },
    arms: { count: input.arms ?? 4, least: 0, reason: "A bell can lack oral arms." },
    armLinks: { count: input.armLinks ?? 2, least: 1, reason: "An arm needs a link." },
  };
  const tentacleLinks: number = builtCount(counts.tentacleLinks.count, counts.tentacleLinks.least);
  const tentacles: number = tentacleLinks === 0 ? 0 : builtCount(counts.tentacles.count, counts.tentacles.least);
  const armLinks: number = builtCount(counts.armLinks.count, counts.armLinks.least);
  const arms: number = armLinks === 0 ? 0 : builtCount(counts.arms.count, counts.arms.least);
  const massKg: number = input.massKg ?? 0.35;
  const material: string = input.material ?? "tissue";

  const bellRadius = scaled(0.5, bellDiameter);
  const tentacleLinkLen = tentacleLinks === 0 ? 0 : scaled(1 / tentacleLinks, tentacleLength);
  const tentacleRadius = scaled(0.25, bellWall);
  const armLinkLen = armLinks === 0 ? 0 : scaled(0.55 / armLinks, tentacleLength);
  const armRadius = scaled(0.55, bellWall);

  const bellPorts: Record<string, ReturnType<typeof partPort>> = {
    base: partPort([0, 0, 0], "base", PART_FRAMES.IDENTITY),
  };

  // Place cardinal and diagonal tentacles using exact axis-aligned port offsets (no host trig).
  const marginOffsets: readonly (readonly [number, number])[] = [
    [1, 0], [-1, 0], [0, 1], [0, -1],
    [0.7, 0.7], [-0.7, 0.7], [0.7, -0.7], [-0.7, -0.7],
  ];
  for (let i: number = 0; i < tentacles; i += 1) {
    const [ox, oy] = marginOffsets[i % marginOffsets.length]!;
    bellPorts[`tentacle${i + 1}Root`] = partPort(
      [scaled(ox, bellRadius), scaled(oy, bellRadius), 0],
      "support",
      PART_FRAMES.Y_TO_NEG_Z,
    );
  }
  for (let i: number = 0; i < arms; i += 1) {
    const [ox, oy] = marginOffsets[i % marginOffsets.length]!;
    bellPorts[`arm${i + 1}Root`] = partPort(
      [scaled(ox * 0.35, bellRadius), scaled(oy * 0.35, bellRadius), scaled(0.15, bellHeight)],
      "support",
      PART_FRAMES.Y_TO_NEG_Z,
    );
  }

  const bell: IAutoMoviePartLeaf = A.leaf({
    element: {
      shape: {
        type: "tube",
        stations: [
          { y: 0, outer: bellRadius, inner: scaled(0.85, bellRadius) },
          { y: bellHeight, outer: scaled(0.2, bellRadius), inner: 0 },
        ],
      },
      material,
      color: JELLYFISH_COLORS.bell,
      weight: { type: "allocated", share: 0.65 },
    },
    ports: bellPorts,
    drawing:
      input.drawing ??
      turnedForm([
        [0.92, 0],
        [1, 0.1],
        [0.96, 0.45],
        [0.78, 0.78],
        [0.45, 0.95],
        [0, 1],
      ]),
  });

  const makeStrand = (
    prefix: string,
    links: number,
    linkLen: PartMeasure,
    radius: PartMeasure,
    share: number,
    color: string,
  ): IAutoMoviePartAssembly => {
    const sUses: Record<string, IAutoMoviePartUse> = {
      root: A.use(
        A.frame({
          base: partPort([0, 0, 0], "base", PART_FRAMES.IDENTITY),
          pivot: partPort([0, 0, 0], "support", PART_FRAMES.Y_TO_POS_X),
        }),
      ),
    };
    const sJoins: Record<string, IAutoMoviePartFixed | IAutoMoviePartAxis> = {};
    const sControls: Record<string, IAutoMoviePartAssembly.Control> = {};
    let prevUse: string = "root";
    let prevPort: string = "pivot";
    for (let k: number = 1; k <= links; k += 1) {
      const lKey: string = `link${k}`;
      const jName: string = k === 1 ? prefix : `${prefix}Link${k}`;
      sUses[lKey] = A.use(
        A.leaf({
          element: {
            shape: {
              type: "tube",
              stations: [
                { y: 0, outer: radius, inner: 0 },
                { y: linkLen, outer: scaled(0.85, radius), inner: 0 },
              ],
            },
            material,
            color,
            weight: { type: "allocated", share },
          },
          ports: {
            top: partPort([0, 0, 0], "base", PART_FRAMES.IDENTITY),
            end: partPort([0, linkLen, 0], "support", PART_FRAMES.Y_TO_POS_X),
          },
        }),
      );
      sJoins[jName] = A.hinge(A.ref(prevUse, prevPort), A.ref(lKey, "top"), "endless");
      sControls[jName] = { joint: jName };
      prevUse = lKey;
      prevPort = "end";
    }
    return A.assemble({
      base: "root",
      uses: sUses,
      joins: sJoins,
      ports: { base: A.ref("root", "base") },
      controls: sControls,
    });
  };

  const uses: Record<string, IAutoMoviePartUse> = { bell: A.use(bell) };
  const joins: Record<string, IAutoMoviePartFixed | IAutoMoviePartAxis> = {};
  const controls: Record<string, IAutoMoviePartAssembly.Control> = {
    contraction: { channel: "contraction" },
  };

  for (let i: number = 1; i <= tentacles; i += 1) {
    const key: string = `tentacle${i}`;
    uses[key] = A.use(makeStrand(key, tentacleLinks, tentacleLinkLen, tentacleRadius, 0.2 / (tentacles * tentacleLinks), JELLYFISH_COLORS.tentacles));
    joins[`${key}Mount`] = A.fixed(A.ref("bell", `${key}Root`), A.ref(key, "base"));
    controls[key] = A.ref(key, key);
  }
  for (let i: number = 1; i <= arms; i += 1) {
    const key: string = `arm${i}`;
    uses[key] = A.use(makeStrand(key, armLinks, armLinkLen, armRadius, 0.15 / (arms * armLinks), JELLYFISH_COLORS.arms));
    joins[`${key}Mount`] = A.fixed(A.ref("bell", `${key}Root`), A.ref(key, "base"));
    controls[key] = A.ref(key, key);
  }

  const assembly: IAutoMoviePartAssembly = A.assemble({
    base: "bell",
    uses,
    joins,
    ports: { base: A.ref("bell", "base") },
    controls,
    totalKg: massKg,
    rig: {
      channels: [
        { id: "contraction", unit: "share", range: { least: 0, most: 1 }, rest: 0 },
      ],
    },
  });
  return statedCounts(assembly, "jellyfish", counts);
}
