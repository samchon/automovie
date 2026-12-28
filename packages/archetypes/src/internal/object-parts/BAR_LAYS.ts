import { OBJECT_TURNS } from "./OBJECT_TURNS";

/**
 * How a bar lies on an object, by the axis it runs along and the way it stands out.
 *
 * `site` turns a site's `+X` along the bar and its `+Y` outward, and `rod` turns the `+Y`
 * of a rod along the bar.
 */
export const BAR_LAYS = {
  "x+y": { along: [1, 0, 0], out: [0, 1, 0], rod: OBJECT_TURNS.Y_TO_POS_X_ROLL, site: OBJECT_TURNS.IDENTITY },
  "x-y": { along: [1, 0, 0], out: [0, -1, 0], rod: OBJECT_TURNS.Y_TO_POS_X_ROLL, site: OBJECT_TURNS.Y_TO_NEG_Y },
  "x+z": { along: [1, 0, 0], out: [0, 0, 1], rod: OBJECT_TURNS.Y_TO_POS_X_ROLL, site: OBJECT_TURNS.Y_TO_POS_Z },
  "x-z": { along: [1, 0, 0], out: [0, 0, -1], rod: OBJECT_TURNS.Y_TO_POS_X_ROLL, site: OBJECT_TURNS.Y_TO_NEG_Z },
  "y+x": { along: [0, 1, 0], out: [1, 0, 0], rod: OBJECT_TURNS.IDENTITY, site: OBJECT_TURNS.UPRIGHT_FACING_POS_X },
  "y-x": { along: [0, 1, 0], out: [-1, 0, 0], rod: OBJECT_TURNS.IDENTITY, site: OBJECT_TURNS.Y_TO_NEG_X_ROLL },
  "y+z": { along: [0, 1, 0], out: [0, 0, 1], rod: OBJECT_TURNS.IDENTITY, site: OBJECT_TURNS.UPRIGHT_FACING_POS_Z },
  "y-z": { along: [0, 1, 0], out: [0, 0, -1], rod: OBJECT_TURNS.IDENTITY, site: OBJECT_TURNS.UPRIGHT_FACING_NEG_Z },
  "z+y": { along: [0, 0, 1], out: [0, 1, 0], rod: OBJECT_TURNS.Y_TO_POS_Z, site: OBJECT_TURNS.X_TO_POS_Z },
  "z-y": { along: [0, 0, 1], out: [0, -1, 0], rod: OBJECT_TURNS.Y_TO_POS_Z, site: OBJECT_TURNS.X_TO_POS_Z_DOWN },
  "z+x": { along: [0, 0, 1], out: [1, 0, 0], rod: OBJECT_TURNS.Y_TO_POS_Z, site: OBJECT_TURNS.Y_TO_POS_X },
  "z-x": { along: [0, 0, 1], out: [-1, 0, 0], rod: OBJECT_TURNS.Y_TO_POS_Z, site: OBJECT_TURNS.Y_TO_NEG_X },
} as const satisfies Readonly<
  Record<
    string,
    {
      readonly along: readonly [number, number, number];
      readonly out: readonly [number, number, number];
      readonly rod: readonly [number, number, number, number];
      readonly site: readonly [number, number, number, number];
    }
  >
>;
