import type { IAutoMovieModelDraw } from "@automovie/interface";

import type { AutoMovieArchetypeArmour } from "../../models/weapons/AutoMovieArchetypeArmour";
import { ARMOUR_SEGMENTS } from "./ARMOUR_SEGMENTS";

type Laws = NonNullable<
  IAutoMovieModelDraw<AutoMovieArchetypeArmour.Dimension>["laws"]
>;

/** How the sizes of a form follow from its record, or from the wearer it is fitted to. */
export function armourLaws(
  form: AutoMovieArchetypeArmour.IForm,
  fitted: boolean,
  build: AutoMovieArchetypeArmour.IBuild,
): Laws {
  switch (form.shell) {
    case "dome":
      return fitted
        ? {
            ...ROUND_HEAD,
            rimDrop: { type: "projection", length: "shellRadius", angle: "rimAngle" },
            height: { operator: "+", left: RADIUS, right: { dimension: "rimDrop" } },
            width: DIAMETER,
            depth: DIAMETER,
          }
        : {
            crownRadius: {
              type: "dome-radius", height: "height", from: build.rim - 90, to: 90,
            },
          };
    case "brimmed":
      return fitted
        ? {
            ...ROUND_HEAD,
            height: { operator: "+", left: RADIUS, right: WALL },
            width: { operator: "*", left: 1, right: { dimension: "depth" } },
          }
        : {};
    case "trunk":
      if (form.wall === "mail")
        return { ...(fitted ? ROUND_CHEST : {}), ...woven(fitted, build.torso) };
      return fitted
        ? {
            ...ROUND_CHEST,
            height: {
              operator: "-",
              left: { dimension: "shoulderHeight" },
              right: { dimension: "waistHeight" },
            },
          }
        : {};
    case "limb": {
      if (!fitted) return {};
      const { length, radius } = ARMOUR_SEGMENTS[form.segment];
      return {
        height: { operator: "*", left: 1, right: { dimension: length } },
        width: {
          operator: "*",
          left: 2,
          right: { operator: "+", left: { dimension: radius }, right: WALL },
        },
        depth: { operator: "*", left: 1, right: { dimension: "width" } },
      };
    }
  }
}

const WALL = { dimension: "thickness" } as const;

const RADIUS = { dimension: "shellRadius" } as const;

const DIAMETER = { operator: "*", left: 2, right: RADIUS } as const;

/** A shell that clears the head by its pad. */
const ROUND_HEAD = {
  shellRadius: {
    operator: "+",
    left: WALL,
    right: {
      operator: "+",
      left: { dimension: "headRadius" },
      right: { dimension: "pad" },
    },
  },
} as const satisfies Laws;

/** A wall outside the chest on every side. */
const ROUND_CHEST = {
  width: {
    operator: "+",
    left: { dimension: "chestBreadth" },
    right: { operator: "*", left: 2, right: WALL },
  },
  depth: {
    operator: "+",
    left: { dimension: "chestDepth" },
    right: { operator: "*", left: 2, right: WALL },
  },
} as const satisfies Laws;

/** The equal sheet of a mail shirt, from its mass over its outline laid flat. */
function woven(
  fitted: boolean,
  { neck, shoulder, arm, spread }: AutoMovieArchetypeArmour.ITorso,
): Laws {
  const across = { dimension: fitted ? "chestBreadth" : "width" } as const;
  const through = { dimension: fitted ? "chestDepth" : "depth" } as const;
  const wide = fitted ? 1 : spread;
  return {
    // The front and the back, the sides, and what goes over the shoulders.
    sheetWidth: {
      operator: "+",
      left: {
        operator: "+",
        left: {
          operator: "*", left: 2 * (1 - neck * shoulder) * wide, right: across,
        },
        right: { operator: "*", left: 2 * (1 - arm), right: through },
      },
      right: {
        operator: "/",
        left: {
          operator: "*",
          left: { operator: "*", left: (1 - neck) * wide, right: across },
          right: through,
        },
        right: { dimension: "height" },
      },
    },
    // Equal mass of solid sheet. Bauforumstahl EPD 2018 p. 3 supplies
    // only the reference steel density, not the shirt's weave or alloy.
    thickness: {
      source: "Bauforumstahl2018.steelSheetThickness",
      inputs: [
        { variable: "mass", dimension: "mass" },
        { variable: "width", dimension: "sheetWidth" },
        { variable: "height", dimension: "height" },
      ],
    },
  };
}
