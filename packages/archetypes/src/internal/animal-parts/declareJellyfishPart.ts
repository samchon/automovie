import type {
  IAutoMoviePartAssembly,
  IAutoMoviePartAxis,
  IAutoMoviePartFixed,
  IAutoMoviePartLeaf,
  IAutoMoviePartUse,
} from "@automovie/interface";

import { builtCount } from "../authored-measures/builtCount";
import { difference } from "../authored-measures/difference";
import { scaled } from "../authored-measures/scaled";
import { turnedForm } from "../detail-forms/turnedForm";
import { JELLYFISH_BUILD } from "../jellyfish-geometry/JELLYFISH_BUILD";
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

  const rim = difference(bellRadius, scaled(0.5, bellWall));
  const inward = scaled(JELLYFISH_BUILD.pulse, rim);
  const closedRadius = difference(bellRadius, inward);
  const closedRim = difference(rim, inward);
  const closedHeight = scaled(JELLYFISH_BUILD.rise, bellHeight);
  const bellPorts: Record<string, ReturnType<typeof partPort>> = {
    base: partPort([0, 0, 0], "base", PART_FRAMES.IDENTITY),
    margin: partPort([bellRadius, 0, 0], "support"),
    crown: partPort([0, bellHeight, 0], "support"),
  };
  const closedPorts: Record<string, readonly [PartMeasure, PartMeasure, PartMeasure]> = {
    margin: [closedRadius, 0, 0],
    crown: [0, closedHeight, 0],
  };

  // The cardinal and diagonal roots lie on the same circle halfway through the wall.
  const marginOffsets: readonly (readonly [number, number])[] = [
    [1, 0], [-1, 0], [0, 1], [0, -1],
    [Math.SQRT1_2, Math.SQRT1_2], [-Math.SQRT1_2, Math.SQRT1_2],
    [Math.SQRT1_2, -Math.SQRT1_2], [-Math.SQRT1_2, -Math.SQRT1_2],
  ];
  for (let i: number = 0; i < tentacles; i += 1) {
    const [ox, oy] = marginOffsets[i % marginOffsets.length]!;
    const name = `tentacle${i + 1}Root`;
    bellPorts[name] = partPort(
      [scaled(ox, rim), 0, scaled(-oy, rim)],
      "support",
      PART_FRAMES.Y_TO_NEG_Y,
    );
    closedPorts[name] = [scaled(ox, closedRim), 0, scaled(-oy, closedRim)];
  }
  for (let i: number = 0; i < arms; i += 1) {
    const [ox, oy] = marginOffsets[i % marginOffsets.length]!;
    bellPorts[`arm${i + 1}Root`] = partPort(
      [scaled(ox * 0.35, bellRadius), scaled(0.15, bellHeight), scaled(-oy * 0.35, bellRadius)],
      "support",
      PART_FRAMES.Y_TO_NEG_Y,
    );
  }

  const bellShape = (radius: PartMeasure, height: PartMeasure) => ({
    type: "dome" as const,
    radii: { x: radius, y: height, z: radius },
    wall: bellWall,
    latitude: { from: 0, to: 90 },
  });
  const bell: IAutoMoviePartLeaf = A.leaf({
    element: {
      shape: bellShape(bellRadius, bellHeight),
      material,
      color: JELLYFISH_COLORS.bell,
      weight: { type: "allocated", share: 0.65 },
    },
    ports: bellPorts,
    form: {
      control: "contraction",
      follows: { solid: true, ports: true, mass: "kept" },
      rows: [
        { at: 0 },
        { at: 1, shape: bellShape(closedRadius, closedHeight), ports: closedPorts },
      ],
    },
    ...(input.drawing !== undefined ? { drawing: input.drawing } : {}),
  });

  const controls: Record<string, IAutoMoviePartAssembly.Control> = {
    contraction: A.ref("bell", "contraction"),
  };
  const strandDrawing = turnedForm([[1, 0], [0.88, 0.45], [0.85, 1]]);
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
            top: partPort([0, 0, 0], "base", PART_FRAMES.Y_TO_POS_X),
            end: partPort([0, linkLen, 0], "support", PART_FRAMES.Y_TO_POS_X),
          },
          drawing: strandDrawing,
        }),
      );
      sJoins[jName] = A.hinge(A.ref(prevUse, prevPort), A.ref(lKey, "top"), "endless");
      sControls[jName] = { joint: jName };
      controls[jName] = A.ref(prefix, jName);
      prevUse = lKey;
      prevPort = "end";
    }
    return A.assemble({
      base: "root",
      uses: sUses,
      joins: sJoins,
      ports: { base: A.ref("root", "base"), tip: A.ref(prevUse, "end") },
      controls: sControls,
    });
  };

  // The dome is authored about local +Y. The animal swims toward +Z.
  const uses: Record<string, IAutoMoviePartUse> = {
    centre: A.use(A.frame({
      base: partPort([0, 0, 0], "base"),
      axis: partPort([0, 0, 0], "support", PART_FRAMES.Y_TO_POS_Z),
    })),
    bell: A.use(bell),
  };
  const joins: Record<string, IAutoMoviePartFixed | IAutoMoviePartAxis> = {
    bellMount: A.fixed(A.ref("centre", "axis"), A.ref("bell", "base")),
  };
  const ports: Record<string, ReturnType<typeof A.ref>> = {
    base: A.ref("centre", "base"),
    margin: A.ref("bell", "margin"),
    crown: A.ref("bell", "crown"),
  };
  for (let i: number = 1; i <= tentacles; i += 1) {
    const key: string = `tentacle${i}`;
    uses[key] = A.use(makeStrand(key, tentacleLinks, tentacleLinkLen, tentacleRadius, 0.2 / (tentacles * tentacleLinks), JELLYFISH_COLORS.tentacles));
    ports[`${key}Root`] = A.ref(key, "base");
    joins[`${key}Mount`] = A.fixed(A.ref("bell", `${key}Root`), A.ref(key, "base"));
    ports[`${key}Tip`] = A.ref(key, "tip");
  }
  for (let i: number = 1; i <= arms; i += 1) {
    const key: string = `arm${i}`;
    uses[key] = A.use(makeStrand(key, armLinks, armLinkLen, armRadius, 0.15 / (arms * armLinks), JELLYFISH_COLORS.arms));
    joins[`${key}Mount`] = A.fixed(A.ref("bell", `${key}Root`), A.ref(key, "base"));
    ports[`${key}Tip`] = A.ref(key, "tip");
  }

  const assembly: IAutoMoviePartAssembly = A.assemble({
    base: "centre",
    uses,
    joins,
    ports,
    controls,
    totalKg: massKg,
  });
  return statedCounts(assembly, "jellyfish", counts);
}
