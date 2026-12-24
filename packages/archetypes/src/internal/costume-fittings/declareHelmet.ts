import type { IAutoMovieModelShapeTube } from "@automovie/interface";

import type { AutoMovieArchetypeArmour } from "../../models/weapons/AutoMovieArchetypeArmour";
import { scaled } from "../authored-measures/scaled";
import { HELMET_COVER } from "./HELMET_COVER";
import type { IArmourShell } from "./IArmourShell";
import { armourPadding } from "./armourPadding";

type Arc = IAutoMovieModelShapeTube.IArc;

/** Turn of one flat face of a helmet, degrees. */
const FACET: number = 22.5;

/** Flat faces over an arc, at least one. */
const facets = ({ from, to }: Arc): number =>
  Math.max(1, Math.round((to - from) / FACET));

/**
 * A full crown over the selected record's eye and jaw openings, with the visor
 * of a model that has one on a pin at each temple.
 */
export function declareHelmet(
  fitted: boolean,
  closed: boolean,
  build: AutoMovieArchetypeArmour.IBuild,
): IArmourShell {
  const { rim, brow, visor, cover: own } = build;
  const plate = { color: build.plateColor, surface: "steel" } as const;
  const ball = { dimension: "shellRadius" } as const;
  const halfDepth = scaled(0.5, { dimension: "depth" } as const);
  const wall = { dimension: "thickness" } as const;
  const shells = (closed
    ? (["met23232", "met26508"] as const)
    : (["met26453", "met25388"] as const)
  ).map((option) => {
    const cover = own ?? HELMET_COVER[option];
    // A visor's temples take the record's width, so its helmet is narrower.
    const across: IArmourShell.Length = fitted
      ? ball
      : scaled(
          0.5 / (cover.visor === undefined ? 1 : visor.proud),
          { dimension: "width" } as const,
        );
    return {
      cover,
      across,
      when: { axis: "model", option },
      radii: fitted
        ? { x: ball, y: ball, z: ball }
        : { x: across, y: { dimension: "crownRadius" } as const, z: halfDepth },
      // Equal along Y and Z, so that it turns about X clear of the crown.
      front: {
        x: scaled(visor.proud, across),
        y: scaled(visor.proud, fitted ? ball : halfDepth),
        z: scaled(visor.proud, fitted ? ball : halfDepth),
      },
    };
  });
  const course = (
    id: string,
    radii: { x: IArmourShell.Length; y: IArmourShell.Length; z: IArmourShell.Length },
    latitude: Arc,
    arc: Arc | null,
    steps: { latitudes: number; longitudes: number } = {
      latitudes: facets(latitude),
      longitudes: arc === null ? 16 : facets(arc),
    },
  ): IArmourShell.Part => ({
    id,
    ...plate,
    shape: {
      type: "dome",
      radii,
      wall,
      latitude,
      ...steps,
      ...(arc === null ? {} : { arc }),
      touch: fitted ? "face" : "vertex",
    },
  });
  const visored = shells.flatMap(({ cover, ...shell }) =>
    cover.visor === undefined ? [] : [{ ...shell, band: cover.visor }],
  );
  const temples = [
    { id: "visor-left", side: 1, middle: 0 },
    { id: "visor-right", side: -1, middle: 180 },
  ] as const;
  const moving = [
    "visor",
    ...temples.flatMap(({ id }) => [id, `${id}-pin`]),
  ];
  return {
    parts: [
      ...shells.flatMap(({ cover, radii, when }) => [
        { ...course("bowl", radii, { from: 0, to: 90 }, null), when },
        { ...course("upper", radii, { from: brow, to: 0 }, cover.upper), when },
        { ...course("lower", radii, { from: rim - 90, to: brow }, cover.lower), when },
      ]),
      ...(fitted ? [armourPadding(build)] : []),
      ...visored.flatMap(({ across, front, band, when }): IArmourShell.Part[] => [
        {
          ...course(
            "visor",
            front,
            band,
            { from: -visor.temple, to: 180 + visor.temple },
            { latitudes: 2, longitudes: 2 * Math.round(90 / visor.temple + 1) },
          ),
          when,
        },
        ...temples.flatMap(({ id, side, middle }): IArmourShell.Part[] => [
          {
            ...course(
              id,
              front,
              { from: band.to, to: -band.to },
              { from: middle - visor.temple, to: middle + visor.temple },
              { latitudes: 2, longitudes: 2 },
            ),
            when,
          },
          {
            id: `${id}-pin`,
            ...plate,
            shape: {
              type: "strut",
              radius: visor.pin,
              from: { part: "bowl", offset: { x: scaled(side, across) } },
              to: {
                part: "bowl",
                offset: {
                  x: scaled(side, { operator: "-", left: front.x, right: wall }),
                },
              },
              round: false,
            },
            when,
          },
        ]),
      ]),
    ],
    connections: [
      ...(fitted ? [] : [{
        parent: {
          part: null,
          offset: { y: { operator: "*", left: 0.5, right: { dimension: "height" } } },
        },
        child: { part: "bowl", align: { y: "max" } },
      } as const]),
      { parent: { part: "bowl" }, child: { part: "upper" } },
      { parent: { part: "bowl" }, child: { part: "lower" } },
      ...(fitted ? [{ parent: { part: "bowl" }, child: { part: "padding" } }] : []),
      ...visored.flatMap(({ when }): IArmourShell.Connection[] =>
        ["visor", ...temples.map(({ id }) => id)].map((id) => ({
          parent: { part: "bowl" },
          child: { part: id },
          when,
        })),
      ),
    ],
    joints: visored.map(({ when }): IArmourShell.Joint => ({
      id: "visor",
      kind: "hinge",
      at: {
        part: "bowl",
        facing: { out: { x: -1, y: 0, z: 0 }, along: { x: 0, y: 0, z: 1 } },
      },
      travel: visor.lift,
      carries: moving,
      when,
    })),
    // @todo The relation reads the visor down and raised. Once the engine proves a
    // clearance over a joint's whole travel, it reads the way between as well.
    relations: visored.map(({ when }): IArmourShell.Relation => ({
      type: "apart",
      things: ["visor", ...temples.map(({ id }) => id)],
      from: ["bowl", "upper", "lower"],
      when,
    })),
  };
}
