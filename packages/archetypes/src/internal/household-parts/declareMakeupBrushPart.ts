import type {
  IAutoMovieColor,
  IAutoMovieModelDeclaration,
  IAutoMoviePartAssembly,
  IAutoMoviePartLeaf,
} from "@automovie/interface";
import type { IAutoMovieArchetypeMounted } from "../../templates/mechanisms/IAutoMovieArchetypeMounted";

import { AutoMovieArchetypePart } from "../../models/core/AutoMovieArchetypePart";
import type { AutoMovieArchetypeMakeupItem } from "../../models/props/household/AutoMovieArchetypeMakeupItem";
import { AutoMovieArchetypeMeasure } from "../../primitives/assembly/AutoMovieArchetypeMeasure";
import { AutoMovieArchetypeTaper } from "../../primitives/shapes/AutoMovieArchetypeTaper";
import { AutoMovieArchetypeTurned } from "../../primitives/shapes/AutoMovieArchetypeTurned";
import { AutoMovieArchetypeFlex } from "../../templates/mechanisms/AutoMovieArchetypeFlex";
import { AutoMovieArchetypeFrame } from "../../templates/mechanisms/AutoMovieArchetypeFrame";
import { MAKEUP_ITEM_COLORS } from "../makeup-item/MAKEUP_ITEM_COLORS";
import { ownSizes } from "../object-parts/ownSizes";
import { type M, lyingAxis, matterOf, site, withSites } from "./partKit";

/** Density of a head of loose hairs, kilograms per cubic metre. An estimate. */
const HAIRS: number = 400;

/** A makeup brush along `+Z` on the butt of its handle and its widest bristles. */
export function declareMakeupBrushPart(
  params: AutoMovieArchetypeMakeupItem.IBrushPartParams,
  reference: AutoMovieArchetypeMakeupItem.IReference["makeupBrush"],
  stock: AutoMovieArchetypeMakeupItem.IBrushBuild,
): IAutoMoviePartAssembly {
  const { size, kg } = ownSizes(reference, params, [
    params.build,
    params.buttDiameter,
    params.bristleBelly,
    params.bristleTip,
  ]);
  const colors = { ...MAKEUP_ITEM_COLORS, ...params.colors };
  const { handleLength, ferruleLength, bristleLength } = size;
  const thickest: number = params.build?.belly ?? stock.belly;
  const handleRadius: M = AutoMovieArchetypeMeasure.product([0.5, size.handleDiameter]);
  const ferruleRadius: M = AutoMovieArchetypeMeasure.product([0.5, size.ferruleDiameter]);
  const bristleRadius: M = AutoMovieArchetypeMeasure.product([0.5, size.bristleDiameter]);
  const buttRadius: M = AutoMovieArchetypeMeasure.product([
    0.5,
    params.buttDiameter ?? AutoMovieArchetypeMeasure.product([0.7, size.handleDiameter]),
  ]);
  const tipRadius: M = AutoMovieArchetypeMeasure.product([
    0.5,
    params.bristleTip ?? AutoMovieArchetypeMeasure.product([0.3, size.bristleDiameter]),
  ]);
  const belly: M =
    params.bristleBelly ?? AutoMovieArchetypeMeasure.product([0.6, bristleLength]);
  const root: M = AutoMovieArchetypeMeasure.sum([handleLength, ferruleLength]);

  const handle = withSites(
    AutoMovieArchetypeTurned.solid({
      stations: [
        { y: 0, radius: buttRadius },
        { y: AutoMovieArchetypeMeasure.product([thickest, handleLength]), radius: handleRadius },
        { y: handleLength, radius: ferruleRadius },
      ],
      matter: matterOf("wood", kg, colors.handle),
    }),
    {
      grip: site(
        [0, AutoMovieArchetypeMeasure.product([0.5, handleLength]), 0],
        [0, 0, 1],
        { type: "span", length: handleLength, radius: handleRadius },
        { along: [0, 1, 0], material: "wood" },
      ),
    },
  );
  const ferrule = AutoMovieArchetypeTurned.solid({
    stations: [
      { y: 0, radius: ferruleRadius },
      { y: ferruleLength, radius: ferruleRadius },
    ],
    matter: matterOf("aluminium", kg, colors.ferrule),
  });
  const ellipse = (angle: number) => {
    const cosine: M = { function: "cos", of: angle };
    const sine: M = { function: "sin", of: angle };
    const radius: M = AutoMovieArchetypeMeasure.sum([
      tipRadius,
      AutoMovieArchetypeMeasure.product([AutoMovieArchetypeMeasure.difference(bristleRadius, tipRadius), cosine]),
    ]);
    const width: M = AutoMovieArchetypeMeasure.product([2, radius]);
    return {
      y: AutoMovieArchetypeMeasure.sum([belly, AutoMovieArchetypeMeasure.product([AutoMovieArchetypeMeasure.difference(bristleLength, belly), sine])]),
      width,
      depth: width,
    };
  };
  const headStations: readonly [
    AutoMovieArchetypeTaper.IOvalStation,
    AutoMovieArchetypeTaper.IOvalStation,
    ...AutoMovieArchetypeTaper.IOvalStation[],
  ] = [
    { y: 0, width: AutoMovieArchetypeMeasure.product([2, ferruleRadius]), depth: AutoMovieArchetypeMeasure.product([2, ferruleRadius]) },
    ellipse(0),
    ellipse(30),
    ellipse(60),
    ellipse(90),
  ];
  const hairWeight = (
    density: number,
  ): IAutoMovieModelDeclaration.IBind<IAutoMoviePartLeaf.IElement, string>["weight"] =>
    kg === undefined
      ? { type: "density", kgPerM3: density }
      : { type: "allocated", density };
  const bristles = withSites(
    AutoMovieArchetypeTaper.oval({
      stations: headStations,
      matter: {
        ...matterOf("fabric", kg, colors.bristles),
        weight: hairWeight(HAIRS),
      },
    }),
    {
      tip: site(
        [0, bristleLength, 0],
        [0, 1, 0],
        { type: "round", radius: tipRadius },
        { along: [1, 0, 0], material: "fabric" },
      ),
    },
  );
  const powder = params.powder;
  const coat: IAutoMoviePartLeaf | undefined = powder === undefined
    ? undefined
    : AutoMovieArchetypeTaper.oval({
        stations: headStations,
        matter: {
          weight: { type: "allocated", density: 0 },
          baseColor: {
            r: powder.r,
            g: powder.g,
            b: powder.b,
            a: 1,
            hex: null,
          } satisfies IAutoMovieColor,
          opacity: 0,
          decal: true,
        },
      });

  const carrier = lyingAxis(
    buttRadius,
    bristleRadius,
    AutoMovieArchetypeMeasure.sum([root, belly]),
    { handle: 0, ferrule: handleLength, bristles: root },
  );
  const powderChannel = powder === undefined
    ? {}
    : {
        controls: { powder: { channel: "powder" } },
        rig: {
          channels: [{
            id: "powder",
            unit: "share" as const,
            range: { least: 0, most: 1 },
            rest: 0,
          }],
        },
      };
  const outputs = coat === undefined
    ? {}
    : {
        outputs: [{
          channel: "powder",
          factor: 1,
          to: { type: "look" as const, part: "powderCoat", property: "opacity" as const },
        }],
      };
  const give = params.give;
  if (give === undefined) {
    const members: Record<string, IAutoMovieArchetypeMounted.IFixed> = {
      handle: { part: handle, at: AutoMovieArchetypePart.ref("body", "handle"), demand: { mount: "base" } },
      ferrule: { part: ferrule, at: AutoMovieArchetypePart.ref("body", "ferrule"), demand: { mount: "base" } },
      bristles: { part: bristles, at: AutoMovieArchetypePart.ref("body", "bristles"), demand: { mount: "base" } },
    };
    if (coat !== undefined)
      members.powderCoat = {
        part: coat,
        at: AutoMovieArchetypePart.ref("body", "bristles"),
        demand: { mount: "base" },
      };
    const frame = AutoMovieArchetypeFrame.part({
      base: "body",
      body: carrier,
      members,
      publish: {
        ports: { base: AutoMovieArchetypePart.ref("body", "base") },
        sites: {
          grip: AutoMovieArchetypePart.ref("handle", "grip"),
          tip: AutoMovieArchetypePart.ref("bristles", "tip"),
        },
        ...(kg === undefined ? {} : { totalKg: kg }),
        ...powderChannel,
      },
    });
    return coat === undefined ? frame : { ...frame, ...outputs };
  }
  const bend = (id: string) => ({
    id,
    about: { x: 1, y: 0, z: 0 },
    sag: give,
    length: bristleLength,
    longest: { operator: "/" as const, left: bristleLength, right: 8 },
    halvings: 3,
    held: "first" as const,
  });
  const base = AutoMovieArchetypeFrame.part({
    base: "body",
    body: carrier,
    members: {
      handle: { part: handle, at: AutoMovieArchetypePart.ref("body", "handle"), demand: { mount: "base" } },
      ferrule: { part: ferrule, at: AutoMovieArchetypePart.ref("body", "ferrule"), demand: { mount: "base" } },
    },
    publish: {
      ports: { base: AutoMovieArchetypePart.ref("body", "base"), bristles: AutoMovieArchetypePart.ref("body", "bristles") },
      sites: { grip: AutoMovieArchetypePart.ref("handle", "grip") },
    },
  });
  const members: Record<string, AutoMovieArchetypeFlex.IFromMember> = {
    bristles: {
      member: {
        part: bristles,
        at: AutoMovieArchetypePart.ref("body", "bristles"),
        demand: { mount: "base" },
        publish: { sites: { tip: "tip" } },
      },
      bend: bend("bristlesBend"),
    },
  };
  if (coat !== undefined)
    members.powderCoat = {
      member: {
        part: coat,
        at: AutoMovieArchetypePart.ref("body", "bristles"),
        demand: { mount: "base" },
      },
      bend: bend("powderCoatBend"),
    };
  const bent = AutoMovieArchetypeFlex.from({
    base: "body",
    body: base,
    drive: { name: "lean", bothWays: true },
    members,
    publish: {
      ports: { base: AutoMovieArchetypePart.ref("body", "base") },
      sites: {
        grip: AutoMovieArchetypePart.ref("body", "grip"),
        tip: AutoMovieArchetypePart.ref("bristles", "tip"),
      },
      ...(kg === undefined ? {} : { totalKg: kg }),
      ...powderChannel,
    },
  });
  return coat === undefined ? bent : { ...bent, ...outputs };
}
