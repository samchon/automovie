import type { IAutoMovieModelDraw } from "@automovie/interface";

import type { AutoMovieArchetypeArmour } from "../../models/weapons/AutoMovieArchetypeArmour";
import { difference } from "../authored-measures/difference";
import { scaled } from "../authored-measures/scaled";
import { projected } from "../authored-measures/projected";
import { ARMOUR_SEGMENTS } from "./ARMOUR_SEGMENTS";
import { MAIL_THICKNESS } from "./MAIL_THICKNESS";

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
            rimDrop: projected("shellRadius", "rimAngle"),
            height: { operator: "+", left: RADIUS, right: { dimension: "rimDrop" } },
            width: DIAMETER,
            depth: DIAMETER,
          }
        : {
            // The dome rises from the latitude of its rim to its pole.
            crownRadius: {
              operator: "/",
              left: { dimension: "height" },
              right: {
                operator: "-",
                left: 1,
                right: { function: "sin", of: difference<never>(build.rim, 90) },
              },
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

type Laws = NonNullable<
  IAutoMovieModelDraw<AutoMovieArchetypeArmour.Dimension>["laws"]
>;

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
          operator: "*", left: scaled<never>(scaled<never>(2, difference<never>(1, scaled<never>(neck, shoulder))), wide), right: across,
        },
        right: { operator: "*", left: scaled<never>(2, difference<never>(1, arm)), right: through },
      },
      right: {
        operator: "/",
        left: {
          operator: "*",
          left: { operator: "*", left: scaled<never>(difference<never>(1, neck), wide), right: across },
          right: through,
        },
        right: { dimension: "height" },
      },
    },
    thickness: MAIL_THICKNESS,
  };
}
