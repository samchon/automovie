import type { IAutoMovieModelDeclaration, IAutoMovieModelShapeTube } from "@automovie/interface";

import type { AutoMovieArchetypeArmour } from "../../models/weapons/AutoMovieArchetypeArmour";
import { difference } from "../authored-measures/difference";
import { quotient } from "../authored-measures/quotient";
import { scaled } from "../authored-measures/scaled";
import { sum } from "../authored-measures/sum";
import { HELMET_COVER } from "./HELMET_COVER";
import type { IArmourShell } from "./IArmourShell";
import { armourFacets } from "./armourFacets";
import { armourPadding } from "./armourPadding";

/**
 * A full crown over the eye and jaw openings of the chosen model or of its author,
 * with a visor on a pin at each temple where the cover has one.
 *
 * @param models The read models the piece may be; none for its author's own.
 */
export function declareHelmet(
  fitted: boolean,
  models: readonly string[],
  build: AutoMovieArchetypeArmour.IBuild,
  colors: Readonly<Record<AutoMovieArchetypeArmour.Colored, string>>,
): IArmourShell {
  const { facet, rim, brow, visor, cover: own } = build;
  const plate = { color: colors.plate, surface: "steel" } as const;
  const ball = { dimension: "shellRadius" } as const;
  const halfDepth = scaled(0.5, { dimension: "depth" } as const);
  const wall = { dimension: "thickness" } as const;
  const covers: Readonly<Record<string, AutoMovieArchetypeArmour.ICover>> =
    HELMET_COVER;
  const choices: readonly (string | undefined)[] =
    models.length > 0 ? models : [undefined];
  const shells = choices.map((option) => {
    const cover =
      own ?? (option === undefined ? undefined : covers[option]) ?? CLOSED;
    // A visor's temples take the record's width, so its helmet is narrower.
    const across: IArmourShell.Length = fitted
      ? ball
      : scaled(
          quotient<Dimension>(0.5, cover.visor === undefined ? 1 : visor.proud),
          { dimension: "width" } as const,
        );
    return {
      cover,
      across,
      when: option === undefined ? undefined : { axis: "model", option },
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
    steps: { latitudes: IArmourShell.Length; longitudes: IArmourShell.Length } = {
      latitudes: armourFacets(facet, latitude),
      longitudes: armourFacets(facet, arc),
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
  const moving = ["visor", ...temples.flatMap(({ id }) => [id, `${id}-pin`])];
  return {
    parts: [
      ...shells.flatMap(({ cover, radii, when }) => [
        { ...course("bowl", radii, { from: 0, to: 90 }, null), when },
        { ...course("upper", radii, { from: brow, to: 0 }, cover.upper), when },
        { ...course("lower", radii, { from: difference<Dimension>(rim, 90), to: brow }, cover.lower), when },
      ]),
      ...(fitted ? [armourPadding(build, colors.padding)] : []),
      ...visored.flatMap(({ across, front, band, when }): IArmourShell.Part[] => [
        {
          ...course(
            "visor",
            front,
            band,
            { from: scaled<Dimension>(-1, visor.temple), to: sum<Dimension>(180, visor.temple) },
            {
              latitudes: 2,
              // The halves meet at the nose, with one more face beyond each temple.
              longitudes: scaled(2, armourFacets(visor.temple, { from: scaled<Dimension>(-1, visor.temple), to: 90 })),
            },
          ),
          when,
        },
        ...temples.flatMap(({ id, side, middle }): IArmourShell.Part[] => [
          {
            ...course(
              id,
              front,
              { from: band.to, to: scaled<Dimension>(-1, band.to) },
              { from: difference<Dimension>(middle, visor.temple), to: sum<Dimension>(middle, visor.temple) },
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
    // The visor's temples are riveted on their pins.
    fits: visored.flatMap(({ when }): IArmourShell.Fit[] =>
      temples.map(({ id }) => ({ parts: [id, `${id}-pin`], depth: wall, when })),
    ),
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
    // The clearance is read with the visor down and raised, not on the way
    // between.
    relations: visored.map(({ when }): IArmourShell.Relation => ({
      type: "apart",
      things: ["visor", ...temples.map(({ id }) => id)],
      from: ["bowl", "upper", "lower"],
      when,
    })),
  };
}

type Dimension = IArmourShell.Dimension;
type Arc = IAutoMovieModelDeclaration.IBind<IAutoMovieModelShapeTube.IArc, Dimension>;

/** A shell closed all round, whose author states no opening. */
const CLOSED: AutoMovieArchetypeArmour.ICover = { upper: null, lower: null };
