import type {
  IAutoMoviePartAssembly,
  IAutoMoviePartLeaf,
} from "@automovie/interface";

import type { AutoMovieArchetypeJellyfish } from "../../../../templates/animals/AutoMovieArchetypeJellyfish";
import { AutoMovieArchetypeChain } from "../../../../templates/mechanisms/AutoMovieArchetypeChain";
import type { IAutoMovieArchetypeMounted } from "../../../../templates/mechanisms/IAutoMovieArchetypeMounted";
import { MOST_COPIES } from "../authored-measures/MOST_COPIES";
import { difference } from "../authored-measures/difference";
import { MEASURE } from "../authored-measures/MEASURE";
import { scaled } from "../authored-measures/scaled";
import { turnedForm } from "../detail-forms/turnedForm";
import { JELLYFISH_BUILD } from "../jellyfish-geometry/JELLYFISH_BUILD";
import { JELLYFISH_COLORS } from "../jellyfish-geometry/JELLYFISH_COLORS";
import { bearingPoint } from "../part-templates/bearingPoint";
import { PART_FRAMES } from "../part-templates/PART_FRAMES";
import { partPort } from "../part-templates/partPort";
import { AutoMovieArchetypeTurned } from "../../../../primitives/shapes/AutoMovieArchetypeTurned";
import { AutoMovieArchetypePart } from "../../../../primitives/assembly/AutoMovieArchetypePart";
import { declareJellyfishBuildPart } from "./declareJellyfishBuildPart";
import type { PartMeasure } from "./PartMeasure";

/**
 * Pure declarative jellyfish assembly with a pulsing domed bell, contraction channel,
 * radially distributed tentacles, and trailing oral arms.
 */
export function declareJellyfishPart(
  input: AutoMovieArchetypeJellyfish.IPartParams = {},
): IAutoMoviePartAssembly {
  if (input.build !== undefined) {
    return declareJellyfishBuildPart({ ...input, build: input.build });
  }
  const bellDiameter = input.bellDiameter ?? 0.2;
  const bellHeight = input.bellHeight ?? 0.12;
  const bellWall = input.bellWall ?? 0.012;
  const tentacleLength = input.tentacleLength ?? 0.45;
  const tentacles = { name: "tentacles", value: input.tentacles ?? 8, least: 0, most: MOST_COPIES, reason: "A bell can lack tentacles." };
  const tentacleLinks = { name: "tentacleLinks", value: input.tentacleLinks ?? 3, least: 1, most: MOST_COPIES, reason: "A tentacle needs a link." };
  const arms = { name: "arms", value: input.arms ?? 4, least: 0, most: MOST_COPIES, reason: "A bell can lack oral arms." };
  const armLinks = { name: "armLinks", value: input.armLinks ?? 2, least: 1, most: MOST_COPIES, reason: "An arm needs a link." };
  const massKg = input.massKg ?? 0.35;
  const material: string = input.material ?? "tissue";
  const colors = { ...JELLYFISH_COLORS, ...input.colors };

  const bellRadius = scaled(0.5, bellDiameter);
  const tentacleRadius = scaled(0.25, bellWall);
  const armRadius = scaled(0.55, bellWall);

  const rim = difference(bellRadius, scaled(0.5, bellWall));
  const inward = scaled(input.pulse ?? JELLYFISH_BUILD.pulse, rim);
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

  const bellShape = (radius: PartMeasure, height: PartMeasure) => ({
    type: "dome" as const,
    radii: { x: radius, y: height, z: radius },
    wall: bellWall,
    latitude: { from: 0, to: 90 },
  });
  const bell: IAutoMoviePartLeaf = AutoMovieArchetypePart.leaf({
    element: {
      shape: bellShape(bellRadius, bellHeight),
      material,
      color: colors.bell,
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

  const strandDrawing = turnedForm([[1, 0], [0.88, 0.45], [0.85, 1]]);
  const strands = (
    kind: "tentacle" | "arm",
    count: IAutoMoviePartAssembly.IGroup["count"],
    links: IAutoMoviePartAssembly.IGroup["count"],
    length: PartMeasure,
    radius: PartMeasure,
    totalShare: number,
    color: string,
  ): IAutoMoviePartAssembly.IGroup => {
    const prefix = kind + "{strand}";
    const link = "link{link}";
    const next = prefix + "Link{link}";
    const n = { dimension: "{strand.count}" };
    const bearing = MEASURE.plus(90, scaled(360, MEASURE.over({ dimension: "{strand.previous}" }, n)));
    const root = kind === "tentacle"
      ? bearingPoint(bearing, rim, 0)
      : bearingPoint(bearing, scaled(0.35, bellRadius), scaled(0.15, bellHeight));
    const linkLen = scaled(MEASURE.over(1, { dimension: "{link.count}" }), length);
    const share = MEASURE.over(totalShare, MEASURE.times(n, { dimension: "{link.count}" }));
    const turned = AutoMovieArchetypeTurned.solid({
      stations: [
        { y: 0, radius },
        { y: linkLen, radius: scaled(0.85, radius) },
      ],
      matter: {
        material,
        color,
        weight: { type: "allocated", share },
      },
      drawing: strandDrawing,
    });
    const section: IAutoMoviePartLeaf = {
      ...turned,
      ports: {
        top: partPort([0, 0, 0], "base", PART_FRAMES.Y_TO_POS_X),
        end: partPort([0, linkLen, 0], "support", PART_FRAMES.Y_TO_POS_X),
      },
    };
    const strand = AutoMovieArchetypePart.assemble({
      base: "root",
      uses: {
        root: AutoMovieArchetypePart.use(AutoMovieArchetypePart.frame({
          base: partPort([0, 0, 0], "base"),
          pivot: partPort([0, 0, 0], "support", PART_FRAMES.Y_TO_POS_X),
        })),
      },
      joins: {},
      ports: { base: AutoMovieArchetypePart.ref("root", "base") },
      groups: [{
        count: links, index: "link", first: 1,
        each: { uses: { [link]: AutoMovieArchetypePart.use(section, { slot: { demand: { mount: "top" } } }) } },
        atFirst: {
          joins: { [prefix]: AutoMovieArchetypePart.hinge(AutoMovieArchetypePart.ref("root", "pivot"), AutoMovieArchetypePart.ref(link, "top"), "endless") },
          controls: { [prefix]: { joint: prefix } },
        },
        afterFirst: {
          joins: { [next]: AutoMovieArchetypePart.hinge(AutoMovieArchetypePart.ref("link{link.previous}", "end"), AutoMovieArchetypePart.ref(link, "top"), "endless") },
          controls: { [next]: { joint: next } },
        },
        atLast: { ports: { tip: AutoMovieArchetypePart.ref(link, "end") } },
      }],
    });
    // A strand with no valid link has no root, control or tip on the bell.
    return {
      count: links, index: "extent",
      atFirst: {
        groups: [{
          count, index: "strand", first: 1,
          each: {
            childPorts: { bell: { [prefix + "Root"]: partPort(root, "support", PART_FRAMES.Y_TO_NEG_Y) } },
            ...(kind === "tentacle" ? {
              childFormPorts: { bell: { 1: { [prefix + "Root"]: bearingPoint(bearing, closedRim, 0) } } },
            } : {}),
            uses: { [prefix]: AutoMovieArchetypePart.use(strand, { slot: { demand: { mount: "base" } } }) },
            joins: { [prefix + "Mount"]: AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("bell", prefix + "Root"), AutoMovieArchetypePart.ref(prefix, "base")) },
            ports: {
              ...(kind === "tentacle" ? { [prefix + "Root"]: AutoMovieArchetypePart.ref(prefix, "base") } : {}),
              [prefix + "Tip"]: AutoMovieArchetypePart.ref(prefix, "tip"),
            },
            controls: { [prefix]: AutoMovieArchetypePart.ref(prefix, prefix) },
            groups: [{
              count: links, index: "link", first: 1,
              afterFirst: { controls: { [next]: AutoMovieArchetypePart.ref(prefix, next) } },
            }],
          },
        }],
      },
    };
  };

  // The dome is authored about local +Y. The animal swims toward +Z.
  const centre = AutoMovieArchetypePart.frame({
    base: partPort([0, 0, 0], "base"),
    axis: partPort([0, 0, 0], "support", PART_FRAMES.Y_TO_POS_Z),
  });
  const branches: Record<string, IAutoMovieArchetypeMounted> = {
    bell: { part: bell, at: AutoMovieArchetypePart.ref("centre", "axis"), demand: { mount: "base" }, joinName: "bellMount" },
  };
  const ports: Record<string, ReturnType<typeof AutoMovieArchetypePart.ref>> = {
    base: AutoMovieArchetypePart.ref("centre", "base"),
    margin: AutoMovieArchetypePart.ref("bell", "margin"),
    crown: AutoMovieArchetypePart.ref("bell", "crown"),
  };
  return AutoMovieArchetypePart.assemble({
    ...AutoMovieArchetypeChain.growth({ base: "centre", body: centre }, branches),
    ports,
    controls: { contraction: AutoMovieArchetypePart.ref("bell", "contraction") },
    totalKg: massKg,
    groups: [
      strands("tentacle", tentacles, tentacleLinks, tentacleLength, tentacleRadius, 0.2, colors.tentacles),
      strands("arm", arms, armLinks, scaled(0.55, tentacleLength), armRadius, 0.15, colors.arms),
    ],
  });
}
