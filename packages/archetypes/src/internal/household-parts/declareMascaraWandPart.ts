import type {
  IAutoMovieColor,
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

/** Density of short hairs round a wire, kilograms per cubic metre. An estimate. */
const HAIRS: number = 400;

/** A mascara wand along `+Z` on the rim of its cap and its widest hairs. */
export function declareMascaraWandPart(
  params: AutoMovieArchetypeMakeupItem.IMascaraWandPartParams,
  reference: AutoMovieArchetypeMakeupItem.IReference["mascaraWand"],
  stock: AutoMovieArchetypeMakeupItem.IWandBuild,
): IAutoMoviePartAssembly {
  const build = params.build;
  const ownReference = {
    capLength: reference.capLength,
    capDiameter: reference.capDiameter,
    wallThickness: reference.wallThickness,
    stemLength: reference.stemLength,
    stemDiameter: reference.stemDiameter,
    brushLength: reference.brushLength,
    brushDiameter: reference.brushDiameter,
    mass: reference.mass,
  };
  const { size, kg } = ownSizes(ownReference, params, [build, params.skirtDepth]);
  const { belly: widest, tip, end, root } = { ...stock, ...build };
  const colors = { ...MAKEUP_ITEM_COLORS, ...params.colors };
  const { capLength, stemLength, brushLength, wallThickness: wall } = size;
  const capRadius: M = AutoMovieArchetypeMeasure.product([0.5, size.capDiameter]);
  const stemRadius: M = AutoMovieArchetypeMeasure.product([0.5, size.stemDiameter]);
  const headRadius: M = AutoMovieArchetypeMeasure.product([0.5, size.brushDiameter]);
  const skirt: M = params.skirtDepth ?? AutoMovieArchetypeMeasure.product([0.45, capLength]);
  const solid: M = AutoMovieArchetypeMeasure.difference(capLength, skirt);
  const held: M = AutoMovieArchetypeMeasure.sum([skirt, AutoMovieArchetypeMeasure.product([root, capLength])]);
  const belly: M = AutoMovieArchetypeMeasure.product([widest, brushLength]);
  const plastic = (color: string) => matterOf("plastic", kg, color);
  const capGripLength = solid;
  const capSkirt = withSites(
    AutoMovieArchetypeTurned.solid({
      stations: [
        { y: 0, radius: capRadius, bore: AutoMovieArchetypeMeasure.difference(capRadius, wall) },
        { y: skirt, radius: capRadius, bore: AutoMovieArchetypeMeasure.difference(capRadius, wall) },
      ],
      matter: plastic(colors.cap),
    }),
    {
      seat: site(
        [0, skirt, 0],
        [0, 1, 0],
        {
          type: "round",
          radius: AutoMovieArchetypeMeasure.difference(capRadius, AutoMovieArchetypeMeasure.product([0.5, wall])),
          thickness: wall,
        },
        { along: [1, 0, 0], material: "plastic" },
      ),
    },
  );
  const cap = withSites(
    AutoMovieArchetypeTurned.solid({
      stations: [
        { y: 0, radius: AutoMovieArchetypeMeasure.product([end.radius, capRadius]) },
        { y: AutoMovieArchetypeMeasure.product([end.length, capLength]), radius: capRadius },
        { y: solid, radius: capRadius },
      ],
      matter: plastic(colors.cap),
    }),
    {
      capGrip: site(
        [0, AutoMovieArchetypeMeasure.product([0.5, solid]), 0],
        [0, 0, 1],
        { type: "span", length: capGripLength, radius: capRadius },
        { along: [0, 1, 0], material: "plastic" },
      ),
    },
  );
  const stem = AutoMovieArchetypeTurned.solid({
    stations: [
      { y: 0, radius: stemRadius },
      { y: AutoMovieArchetypeMeasure.sum([held, stemLength]), radius: stemRadius },
    ],
    matter: plastic(colors.rod),
  });
  const headStations: readonly [
    AutoMovieArchetypeTaper.IOvalStation,
    AutoMovieArchetypeTaper.IOvalStation,
    ...AutoMovieArchetypeTaper.IOvalStation[],
  ] = [
    { y: 0, width: AutoMovieArchetypeMeasure.product([2, stemRadius]), depth: AutoMovieArchetypeMeasure.product([2, stemRadius]) },
    { y: belly, width: AutoMovieArchetypeMeasure.product([2, headRadius]), depth: AutoMovieArchetypeMeasure.product([2, headRadius]) },
    {
      y: brushLength,
      width: AutoMovieArchetypeMeasure.product([2, AutoMovieArchetypeMeasure.product([tip, headRadius])]),
      depth: AutoMovieArchetypeMeasure.product([2, AutoMovieArchetypeMeasure.product([tip, headRadius])]),
    },
  ];
  const hairWeight = (
    density: number,
  ) => kg === undefined
    ? { type: "density" as const, kgPerM3: density }
    : { type: "allocated" as const, density };
  const brush = withSites(
    AutoMovieArchetypeTaper.oval({
      stations: headStations,
      matter: {
        ...matterOf("fabric", kg, colors.brush),
        weight: hairWeight(HAIRS),
      },
    }),
    {
      wandTip: site(
        [0, brushLength, 0],
        [0, 1, 0],
        { type: "round", radius: AutoMovieArchetypeMeasure.product([tip, headRadius]) },
        { along: [1, 0, 0], material: "fabric" },
      ),
    },
  );
  const mascara = params.mascara;
  const coat: IAutoMoviePartLeaf | undefined = mascara === undefined
    ? undefined
    : AutoMovieArchetypeTaper.oval({
        stations: headStations,
        matter: {
          weight: { type: "allocated", density: 0 },
          baseColor: {
            r: mascara.r,
            g: mascara.g,
            b: mascara.b,
            a: 1,
            hex: null,
          } satisfies IAutoMovieColor,
          opacity: 0,
          decal: true,
        },
      });

  const carrier = lyingAxis(
    capRadius,
    headRadius,
    AutoMovieArchetypeMeasure.sum([stemLength, belly]),
    {
      cap: AutoMovieArchetypeMeasure.product([-1, capLength]),
      skirt: AutoMovieArchetypeMeasure.product([-1, skirt]),
      stem: AutoMovieArchetypeMeasure.product([-1, held]),
      brush: stemLength,
    },
  );
  const mascaraChannel = mascara === undefined
    ? {}
    : {
        controls: { mascara: { channel: "mascara" } },
        rig: {
          channels: [{
            id: "mascara",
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
          channel: "mascara",
          factor: 1,
          to: { type: "look" as const, part: "mascaraCoat", property: "opacity" as const },
        }],
      };
  const give = params.give;
  if (give === undefined) {
    const members: Record<string, IAutoMovieArchetypeMounted.IFixed> = {
      cap: { part: cap, at: AutoMovieArchetypePart.ref("body", "cap"), demand: { mount: "base" } },
      capSkirt: { part: capSkirt, at: AutoMovieArchetypePart.ref("body", "skirt"), demand: { mount: "base" } },
      stem: { part: stem, at: AutoMovieArchetypePart.ref("body", "stem"), demand: { mount: "base" } },
      brush: { part: brush, at: AutoMovieArchetypePart.ref("body", "brush"), demand: { mount: "base" } },
    };
    if (coat !== undefined)
      members.mascaraCoat = {
        part: coat,
        at: AutoMovieArchetypePart.ref("body", "brush"),
        demand: { mount: "base" },
      };
    const frame = AutoMovieArchetypeFrame.part({
      base: "body",
      body: carrier,
      members,
      publish: {
        ports: { base: AutoMovieArchetypePart.ref("body", "base") },
        sites: {
          capGrip: AutoMovieArchetypePart.ref("cap", "capGrip"),
          seat: AutoMovieArchetypePart.ref("capSkirt", "seat"),
          wandTip: AutoMovieArchetypePart.ref("brush", "wandTip"),
        },
        ...(kg === undefined ? {} : { totalKg: kg }),
        ...mascaraChannel,
      },
    });
    return coat === undefined ? frame : { ...frame, ...outputs };
  }
  const bend = (id: string) => ({
    id,
    about: { x: 1, y: 0, z: 0 },
    sag: give,
    length: brushLength,
    longest: { operator: "/" as const, left: brushLength, right: 8 },
    halvings: 3,
    held: "first" as const,
  });
  const base = AutoMovieArchetypeFrame.part({
    base: "body",
    body: carrier,
    members: {
      cap: { part: cap, at: AutoMovieArchetypePart.ref("body", "cap"), demand: { mount: "base" } },
      capSkirt: { part: capSkirt, at: AutoMovieArchetypePart.ref("body", "skirt"), demand: { mount: "base" } },
      stem: { part: stem, at: AutoMovieArchetypePart.ref("body", "stem"), demand: { mount: "base" } },
    },
    publish: {
      ports: { base: AutoMovieArchetypePart.ref("body", "base"), brush: AutoMovieArchetypePart.ref("body", "brush") },
      sites: {
        capGrip: AutoMovieArchetypePart.ref("cap", "capGrip"),
        seat: AutoMovieArchetypePart.ref("capSkirt", "seat"),
      },
    },
  });
  const members: Record<string, AutoMovieArchetypeFlex.IFromMember> = {
    brush: {
      member: {
        part: brush,
        at: AutoMovieArchetypePart.ref("body", "brush"),
        demand: { mount: "base" },
      },
      bend: bend("brushBend"),
    },
  };
  if (coat !== undefined)
    members.mascaraCoat = {
      member: {
        part: coat,
        at: AutoMovieArchetypePart.ref("body", "brush"),
        demand: { mount: "base" },
      },
      bend: bend("mascaraCoatBend"),
    };
  const bent = AutoMovieArchetypeFlex.from({
    base: "body",
    body: base,
    drive: { name: "lean", bothWays: true },
    members,
    publish: {
      ports: { base: AutoMovieArchetypePart.ref("body", "base") },
      sites: {
        capGrip: AutoMovieArchetypePart.ref("body", "capGrip"),
        seat: AutoMovieArchetypePart.ref("body", "seat"),
        wandTip: AutoMovieArchetypePart.ref("brush", "wandTip"),
      },
      ...(kg === undefined ? {} : { totalKg: kg }),
      ...mascaraChannel,
    },
  });
  return coat === undefined ? bent : { ...bent, ...outputs };
}
