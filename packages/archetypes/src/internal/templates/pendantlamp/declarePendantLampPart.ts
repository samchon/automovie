import { PENDANT_LAMP_SIZES } from "./PENDANT_LAMP_SIZES";
import { PENDANT_LAMP_COLORS } from "./PENDANT_LAMP_COLORS";
import type {
  IAutoMovieModelDeclaration,
  IAutoMoviePartAssembly,
  IAutoMoviePartLeaf,
} from "@automovie/interface";

import { AutoMovieArchetypeMeasure } from "../../../primitives/assembly/AutoMovieArchetypeMeasure";
import { AutoMovieArchetypePart } from "../../../primitives/assembly/AutoMovieArchetypePart";
import { AutoMovieArchetypeMatter } from "../../../primitives/physics/AutoMovieArchetypeMatter";
import { AutoMovieArchetypeBar } from "../../../primitives/shapes/AutoMovieArchetypeBar";
import { AutoMovieArchetypeTurned } from "../../../primitives/shapes/AutoMovieArchetypeTurned";
import type { AutoMovieArchetypePendantLamp } from "../../../templates/props/AutoMovieArchetypePendantLamp";

type Measure = IAutoMovieModelDeclaration.IExpression<string>;

const DEFAULT_SWAY_DEG: number = 45;

/** A pendant lamp hanging from its ceiling hook with nested `swing` / `swingSide` hinges. */
export function declarePendantLampPart(
  params: AutoMovieArchetypePendantLamp.IPartParams = {},
): IAutoMoviePartAssembly {
  const sizes: typeof AutoMovieArchetypePendantLamp.SIZES = PENDANT_LAMP_SIZES;
  const colors: typeof AutoMovieArchetypePendantLamp.COLORS = PENDANT_LAMP_COLORS;
  const height: Measure = params.height ?? sizes.height;
  const shadeDiameter: Measure = params.shade ?? sizes.shade;
  const cord: Measure = params.cord ?? sizes.cord;
  const wire: Measure = params.wire ?? sizes.wire;
  const wall: Measure = params.wall ?? sizes.wall;
  const sway: Measure = params.sway ?? DEFAULT_SWAY_DEG;
  const negSway: Measure = AutoMovieArchetypeMeasure.product([-1, sway]);
  const authored: boolean =
    params.height !== undefined ||
    params.shade !== undefined ||
    params.cord !== undefined ||
    params.wire !== undefined ||
    params.wall !== undefined;
  const allocated: boolean = params.kg !== undefined || !authored;
  const totalKg: Measure | undefined = params.kg ?? (authored ? undefined : sizes.mass);
  const palette = { ...colors, ...params.colors };
  const shadeRadius: Measure = AutoMovieArchetypeMeasure.product([0.5, shadeDiameter]);
  const wireRadius: Measure = AutoMovieArchetypeMeasure.product([0.5, wire]);
  const held: Measure = AutoMovieArchetypeMeasure.product([0.1, height]);
  const halfHeld: Measure = AutoMovieArchetypeMeasure.product([0.5, held]);
  const gripX: Measure = AutoMovieArchetypeMeasure.difference(
    AutoMovieArchetypeMeasure.product([0.5, wall]),
    shadeRadius,
  );
  const gripY: Measure = AutoMovieArchetypeMeasure.difference(height, halfHeld);

  const cordMatter = allocated
    ? { ...AutoMovieArchetypeMatter.shared("plastic"), color: palette.cord }
    : { ...AutoMovieArchetypeMatter.weighed("plastic"), color: palette.cord };
  const shadeMatter = allocated
    ? { ...AutoMovieArchetypeMatter.shared("aluminium"), color: palette.shade }
    : { ...AutoMovieArchetypeMatter.weighed("aluminium"), color: palette.shade };

  const cordLeaf: IAutoMoviePartLeaf = {
    ...AutoMovieArchetypeBar.between({
      matter: cordMatter,
      from: [0, 0, 0],
      to: [0, AutoMovieArchetypeMeasure.product([-1, cord]), 0],
      radius: wireRadius,
    }),
    ports: {
      base: {
        accepts: "both",
        frame: { type: "facing", xyz: [0, 0, 0], out: [0, 0, 1], along: [1, 0, 0] },
      },
      end: {
        accepts: "support",
        frame: {
          type: "turns",
          xyz: [0, AutoMovieArchetypeMeasure.product([-1, cord]), 0],
          turns: [{ axis: "x", degrees: 180 }],
        },
      },
    },
    sites: {
      hook: {
        frame: { type: "facing", xyz: [0, 0, 0], out: [0, 1, 0], along: [1, 0, 0] },
        surface: { type: "point" },
        material: "steel",
      },
    },
  };

  const shade: IAutoMoviePartLeaf = {
    ...AutoMovieArchetypeTurned.vessel({
      matter: shadeMatter,
      stations: [
        { y: 0, radius: shadeRadius },
        { y: height, radius: shadeRadius },
      ],
      wall,
      floor: wall,
    }),
    sites: {
      grip: {
        frame: { type: "facing", xyz: [gripX, gripY, 0], out: [-1, 0, 0], along: [0, 0, 1] },
        surface: {
          type: "span",
          length: held,
          radius: AutoMovieArchetypeMeasure.product([0.5, wall]),
        },
        material: "aluminium",
      },
      light: {
        frame: { type: "facing", xyz: [0, wall, 0], out: [0, 1, 0], along: [1, 0, 0] },
        surface: { type: "point" },
        material: "aluminium",
      },
    },
  };

  const rig = AutoMovieArchetypePart.frame({
    hook: {
      accepts: "support",
      frame: { type: "facing", xyz: [0, 0, 0], out: [0, 1, 0], along: [1, 0, 0] },
    },
    swingMount: {
      accepts: "support",
      frame: { type: "facing", xyz: [0, 0, 0], out: [1, 0, 0], along: [0, 1, 0] },
    },
  });

  const swayFrame = AutoMovieArchetypePart.frame({
    in: {
      accepts: "both",
      frame: { type: "facing", xyz: [0, 0, 0], out: [1, 0, 0], along: [0, 1, 0] },
    },
    out: {
      accepts: "support",
      frame: { type: "facing", xyz: [0, 0, 0], out: [0, 0, 1], along: [1, 0, 0] },
    },
  });

  return AutoMovieArchetypePart.assemble({
    base: "rig",
    ...(totalKg === undefined ? {} : { totalKg }),
    uses: {
      rig: AutoMovieArchetypePart.use(rig),
      sway: AutoMovieArchetypePart.use(swayFrame),
      cord: AutoMovieArchetypePart.use(cordLeaf),
      shade: AutoMovieArchetypePart.use(shade),
    },
    joins: {
      swing: AutoMovieArchetypePart.hinge(
        AutoMovieArchetypePart.ref("rig", "swingMount"),
        AutoMovieArchetypePart.ref("sway", "in"),
        [negSway, sway],
      ),
      swingSide: AutoMovieArchetypePart.hinge(
        AutoMovieArchetypePart.ref("sway", "out"),
        AutoMovieArchetypePart.ref("cord", "base"),
        [negSway, sway],
      ),
      shade: AutoMovieArchetypePart.fixed(
        AutoMovieArchetypePart.ref("cord", "end"),
        AutoMovieArchetypePart.ref("shade", "base"),
      ),
    },
    ports: { base: AutoMovieArchetypePart.ref("rig", "hook") },
    controls: {
      swing: { joint: "swing" },
      swingSide: { joint: "swingSide" },
    },
    sites: {
      hook: AutoMovieArchetypePart.ref("cord", "hook"),
      grip: AutoMovieArchetypePart.ref("shade", "grip"),
      light: AutoMovieArchetypePart.ref("shade", "light"),
    },
  });
}
