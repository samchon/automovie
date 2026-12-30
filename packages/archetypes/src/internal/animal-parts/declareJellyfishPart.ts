import type {
  IAutoMoviePartAssembly,
  IAutoMoviePartLeaf,
} from "@automovie/interface";

import type { AutoMovieArchetypeJellyfish } from "../../models/animals/aquatic/AutoMovieArchetypeJellyfish";
import { AutoMovieArchetypeChain as Chain } from "../../templates/AutoMovieArchetypeChain";
import type { IMountedPart } from "../templates/IMountedPart";
import { MOST_COPIES } from "../authored-measures/MOST_COPIES";
import { difference } from "../authored-measures/difference";
import { MEASURE as M } from "../authored-measures/MEASURE";
import { scaled } from "../authored-measures/scaled";
import { turnedForm } from "../detail-forms/turnedForm";
import { JELLYFISH_BUILD } from "../jellyfish-geometry/JELLYFISH_BUILD";
import { JELLYFISH_COLORS } from "../jellyfish-geometry/JELLYFISH_COLORS";
import { bearingPoint } from "../part-templates/bearingPoint";
import { PART_FRAMES } from "../part-templates/PART_FRAMES";
import { partPort } from "../part-templates/partPort";
import { AutoMovieArchetypePart as A } from "../../models/core/AutoMovieArchetypePart";
import type { PartMeasure } from "./PartMeasure";

/**
 * Pure declarative jellyfish assembly with a pulsing domed bell, contraction channel,
 * radially distributed tentacles, and trailing oral arms.
 */
export function declareJellyfishPart(
  input: AutoMovieArchetypeJellyfish.IPartParams = {},
): IAutoMoviePartAssembly {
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

  const bellRadius = scaled(0.5, bellDiameter);
  const tentacleRadius = scaled(0.25, bellWall);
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
    const bearing = M.plus(90, scaled(360, M.over({ dimension: "{strand.previous}" }, n)));
    const root = kind === "tentacle"
      ? bearingPoint(bearing, rim, 0)
      : bearingPoint(bearing, scaled(0.35, bellRadius), scaled(0.15, bellHeight));
    const linkLen = scaled(M.over(1, { dimension: "{link.count}" }), length);
    const share = M.over(totalShare, M.times(n, { dimension: "{link.count}" }));
    const section = A.leaf({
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
    });
    const strand = A.assemble({
      base: "root",
      uses: {
        root: A.use(A.frame({
          base: partPort([0, 0, 0], "base"),
          pivot: partPort([0, 0, 0], "support", PART_FRAMES.Y_TO_POS_X),
        })),
      },
      joins: {},
      ports: { base: A.ref("root", "base") },
      groups: [{
        count: links, index: "link", first: 1,
        each: { uses: { [link]: A.use(section, { slot: { demand: { mount: "top" } } }) } },
        atFirst: {
          joins: { [prefix]: A.hinge(A.ref("root", "pivot"), A.ref(link, "top"), "endless") },
          controls: { [prefix]: { joint: prefix } },
        },
        afterFirst: {
          joins: { [next]: A.hinge(A.ref("link{link.previous}", "end"), A.ref(link, "top"), "endless") },
          controls: { [next]: { joint: next } },
        },
        atLast: { ports: { tip: A.ref(link, "end") } },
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
            uses: { [prefix]: A.use(strand, { slot: { demand: { mount: "base" } } }) },
            joins: { [prefix + "Mount"]: A.fixed(A.ref("bell", prefix + "Root"), A.ref(prefix, "base")) },
            ports: {
              ...(kind === "tentacle" ? { [prefix + "Root"]: A.ref(prefix, "base") } : {}),
              [prefix + "Tip"]: A.ref(prefix, "tip"),
            },
            controls: { [prefix]: A.ref(prefix, prefix) },
            groups: [{
              count: links, index: "link", first: 1,
              afterFirst: { controls: { [next]: A.ref(prefix, next) } },
            }],
          },
        }],
      },
    };
  };

  // The dome is authored about local +Y. The animal swims toward +Z.
  const centre = A.frame({
    base: partPort([0, 0, 0], "base"),
    axis: partPort([0, 0, 0], "support", PART_FRAMES.Y_TO_POS_Z),
  });
  const branches: Record<string, IMountedPart> = {
    bell: { part: bell, at: A.ref("centre", "axis"), demand: { mount: "base" }, joinName: "bellMount" },
  };
  const ports: Record<string, ReturnType<typeof A.ref>> = {
    base: A.ref("centre", "base"),
    margin: A.ref("bell", "margin"),
    crown: A.ref("bell", "crown"),
  };
  return A.assemble({
    ...Chain.growth({ base: "centre", body: centre }, branches),
    ports,
    controls: { contraction: A.ref("bell", "contraction") },
    totalKg: massKg,
    groups: [
      strands("tentacle", tentacles, tentacleLinks, tentacleLength, tentacleRadius, 0.2, JELLYFISH_COLORS.tentacles),
      strands("arm", arms, armLinks, scaled(0.55, tentacleLength), armRadius, 0.15, JELLYFISH_COLORS.arms),
    ],
  });
}
