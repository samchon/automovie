import { AutoMovieCoreVector3 } from "@automovie/core";
import type { IAutoMovieVector3 } from "@automovie/interface";

import type { AutoMovieArchetypeEquine } from "../../animals/equine/AutoMovieArchetypeEquine";
import type { AutoMovieArchetypeBuilder } from "../../core/AutoMovieArchetypeBuilder";
import { AutoMovieArchetypeFrame } from "../../core/AutoMovieArchetypeFrame";
import { EQUINE_STIRRUP_FILLIS } from "./EQUINE_STIRRUP_FILLIS";
import { EQUINE_STIRRUP_HANG } from "./EQUINE_STIRRUP_HANG";
import { EQUINE_STIRRUP_LEATHER_RADIUS } from "./EQUINE_STIRRUP_LEATHER_RADIUS";
import { EQUINE_STIRRUP_STEEL_RADIUS } from "./EQUINE_STIRRUP_STEEL_RADIUS";
import { EQUINE_STIRRUP_TREAD } from "./EQUINE_STIRRUP_TREAD";
import { EQUINE_TACK_METAL } from "./EQUINE_TACK_METAL";
import type { IEquineStirrupProps } from "./IEquineStirrupProps";
import type { IEquineStirrupSection } from "./IEquineStirrupSection";
import { outsideEquineStirrup } from "./outsideEquineStirrup";
import { tangentsEquineStirrup } from "./tangentsEquineStirrup";

/**
 * Lay the physical tread, arch, eye and leather of one conventional stirrup.
 * WO2007052127A1, figures 1 and 2, shows the tread at the bases of the arch and
 * opening 301 for the leather above the foot. AJ Tack's Fillis iron gives the
 * overall height and eye width
 * (ajtack.com/products/aj-tack-stainless-steel-fillis-stirrup-irons). An
 * elliptical arch and round stock approximate the outline and thickness. The
 * arch's side stock fits inside the base's rim outside the full clear tread.
 * The leather's two runs pass outside the barrel and close around the eye's
 * lower rail. The authored drop places the tread, including the iron.
 *
 * The iron hangs on its leather. The `<side>StirrupSwing` hinge, where the
 * leather leaves the barrel, swings its free run, the iron and its tread out
 * from the barrel, as a rider's leg pushes them; the `<side>StirrupLevel`
 * hinge at the eye follows it back, so the iron and its tread hang plumb. At
 * rest both hang as laid, against the barrel.
 * @param builder The equid being built, with the saddle tree already laid.
 * @param props The placed tread, the saddle edge and the torso section.
 */
export function layEquineStirrup(
  builder: AutoMovieArchetypeBuilder<
    AutoMovieArchetypeEquine.Affordance,
    AutoMovieArchetypeEquine.Dimension
  >,
  props: IEquineStirrupProps,
): void {
  const {
    side,
    tread,
    width,
    drop,
    leathers,
    saddle,
    barrel,
    color,
  }: IEquineStirrupProps = props;
  const prefix: string = `stirrup-${side}`;
  const sign: number = side === "left" ? 1 : -1;
  const eye: number = EQUINE_STIRRUP_FILLIS.eye / 2 +
    EQUINE_STIRRUP_STEEL_RADIUS;
  const above: number = EQUINE_STIRRUP_FILLIS.height -
    EQUINE_STIRRUP_TREAD.thickness -
    EQUINE_STIRRUP_STEEL_RADIUS;
  const lower: number = above -
    2 * (EQUINE_STIRRUP_STEEL_RADIUS +
    EQUINE_STIRRUP_LEATHER_RADIUS);
  const half: number = width / 2 + EQUINE_STIRRUP_STEEL_RADIUS;
  const branchRadius: number = EQUINE_STIRRUP_STEEL_RADIUS / 2;
  function point(x: number, y: number, z: number = 0): IAutoMovieVector3 {
    return AutoMovieCoreVector3.create(tread.x + x, tread.y + y, tread.z + z);
  }
  const metal: AutoMovieArchetypeBuilder.IOptions = {
    color: EQUINE_TACK_METAL,
    share: 0,
  };
  const round: AutoMovieArchetypeBuilder.IOptions & { round: true } = {
    ...metal,
    round: true,
  };
  // The iron hangs plumb from its eye, and the leather's free run swings with
  // the iron from where it leaves the barrel; the bar stays on the saddle.
  const plumb: string[] = [];
  function iron(id: string): string {
    plumb.push(id);
    return id;
  }

  builder.box(
    iron(prefix),
    AutoMovieCoreVector3.create(
      width,
      EQUINE_STIRRUP_TREAD.thickness,
      EQUINE_STIRRUP_TREAD.depth,
    ),
    point(0, -EQUINE_STIRRUP_TREAD.thickness / 2),
    metal,
  );
  builder.box(
    iron(`${prefix}-base`),
    AutoMovieCoreVector3.create(
      2 * half,
      EQUINE_STIRRUP_TREAD.thickness / 2,
      EQUINE_STIRRUP_TREAD.depth,
    ),
    point(0, (-3 * EQUINE_STIRRUP_TREAD.thickness) / 4),
    metal,
  );

  // Fit each branch's half-stock in the single-radius rim. Moving its axis
  // inward by the radius reduction preserves the opening at the tread.
  const from: number = EQUINE_STIRRUP_STEEL_RADIUS;
  const run: number = half - eye;
  const rise: number = lower - from;
  const segments: number = Math.ceil(
    Math.PI / 2 / (2 * Math.acos(1 - EQUINE_STIRRUP_STEEL_RADIUS / Math.max(run, rise))),
  );
  for (const end of [-1, 1]) {
    function branch(x: number, y: number): IAutoMovieVector3 {
      return point(end * (x - branchRadius), y);
    }
    let previous: IAutoMovieVector3 = branch(half, from);
    builder.rod(
      iron(`${prefix}-foot-${end}`),
      branchRadius,
      branch(half, -EQUINE_STIRRUP_STEEL_RADIUS),
      previous,
      round,
    );
    for (let index: number = 1; index <= segments; ++index) {
      const angle: number = (index * Math.PI) / (2 * segments);
      const next: IAutoMovieVector3 = branch(
        eye + run * Math.cos(angle),
        from + rise * Math.sin(angle),
      );
      builder.rod(
        iron(`${prefix}-arch-${end}-${index}`),
        branchRadius,
        previous,
        next,
        round,
      );
      previous = next;
    }
    builder.rod(
      iron(`${prefix}-eye-${end}`),
      EQUINE_STIRRUP_STEEL_RADIUS,
      point(end * eye, lower),
      point(end * eye, above),
      round,
    );
  }
  builder.rod(
    iron(`${prefix}-bearing`),
    EQUINE_STIRRUP_STEEL_RADIUS,
    point(-eye, lower),
    point(eye, lower),
    round,
  );
  builder.rod(
    iron(`${prefix}-crown`),
    EQUINE_STIRRUP_STEEL_RADIUS,
    point(-eye, above),
    point(eye, above),
    round,
  );

  const wrap: number = EQUINE_STIRRUP_STEEL_RADIUS +
    EQUINE_STIRRUP_LEATHER_RADIUS;
  const axis: number = barrel.from.y;
  const leather: AutoMovieArchetypeBuilder.IOptions & { round: true } = {
    color,
    share: 0,
    round: true,
  };
  const route: readonly IEquineStirrupSection[] = outsideEquineStirrup({
    start: { x: saddle.x, y: saddle.y - axis },
    end: { x: Math.abs(tread.x), y: tread.y + lower - axis },
    section: barrel.section,
  });
  function placed(
    section: IEquineStirrupSection,
    offset: number,
  ): IAutoMovieVector3 {
    return AutoMovieCoreVector3.create(
      sign * section.x,
      axis + section.y,
      tread.z + offset,
    );
  }
  builder.rod(
    `${prefix}-bar`,
    EQUINE_STIRRUP_STEEL_RADIUS,
    placed(route[0]!, -wrap),
    placed(route[0]!, wrap),
    round,
  );
  // The run below the leather's last touch of the barrel hangs free, a span
  // from that touch to the eye's lower rail that swings and stretches with the
  // iron; the runs wrapped on the barrel above it stay.
  const free: number = route.length - 1;
  function leatherRun(end: number, index: number): string {
    return end === -1 && index === 1
      ? `leather-${side}`
      : `leather-${side}-${end}-${index}`;
  }
  for (const end of [-1, 1])
    for (let index: number = 1; index < route.length; ++index) {
      const from: IAutoMovieVector3 = placed(route[index - 1]!, end * wrap);
      const to: IAutoMovieVector3 = placed(route[index]!, end * wrap);
      if (index === free)
        builder.span(
          leatherRun(end, index),
          builder.anchor(index === 1 ? `${prefix}-bar` : leatherRun(end, index - 1), from),
          builder.anchor(`${prefix}-bearing`, to),
          EQUINE_STIRRUP_LEATHER_RADIUS,
          leather,
        );
      else builder.rod(leatherRun(end, index), EQUINE_STIRRUP_LEATHER_RADIUS, from, to, leather);
    }

  // The two hanging runs meet on the underside of the round lower eye rail.
  const under: readonly IEquineStirrupSection[] = tangentsEquineStirrup(
    wrap,
    Math.PI,
    2 * Math.PI,
  );
  function turn(section: IEquineStirrupSection): IAutoMovieVector3 {
    return point(0, lower + section.y, section.x);
  }
  for (let index: number = 1; index < under.length; ++index)
    builder.rod(
      iron(`leather-${side}-turn-${index}`),
      EQUINE_STIRRUP_LEATHER_RADIUS,
      turn(under[index - 1]!),
      turn(under[index]!),
      leather,
    );

  // The leather's free run swings out about the fore-and-aft line where it
  // leaves the barrel (the bar itself when it never touches it). The hinge's
  // +Y is its axis, so a positive swing carries the iron away from the barrel.
  const swing: AutoMovieArchetypeEquine.Affordance = `${side}StirrupSwing`;
  const level: AutoMovieArchetypeEquine.Affordance = `${side}StirrupLevel`;
  builder.affordance({
    id: swing,
    kind: "hinge",
    frame: AutoMovieArchetypeFrame.facing(
      placed(route[free - 1]!, 0),
      AutoMovieCoreVector3.create(0, 0, sign),
      AutoMovieCoreVector3.create(sign, 0, 0),
    ),
    extent: null,
    travel: EQUINE_STIRRUP_HANG,
  });
  // The leather lengthens or shortens along its free run within the leathers'
  // range, carrying the iron down or up; at rest it keeps the drawn drop.
  const length: AutoMovieArchetypeEquine.Affordance = `${side}StirrupLeather`;
  const top: IAutoMovieVector3 = placed(route[free - 1]!, 0);
  builder.affordance({
    id: length,
    kind: "slider",
    frame: AutoMovieArchetypeFrame.facing(
      top,
      AutoMovieCoreVector3.create(0, 0, sign),
      AutoMovieCoreVector3.subtract(point(0, lower), top),
    ),
    extent: null,
    // An authored drop outside the read leathers widens their range to it.
    travel: Math.max(leathers[1], drop) - drop,
    ...(drop > leathers[0] ? { reverse: drop - leathers[0] } : {}),
    rides: swing,
  });
  // The iron hangs plumb from its eye as the leather swings: it turns back
  // about the eye's fore-and-aft line as far as the leather swings out.
  builder.affordance({
    id: level,
    kind: "hinge",
    frame: AutoMovieArchetypeFrame.facing(
      point(0, lower),
      AutoMovieCoreVector3.create(0, 0, sign),
      AutoMovieCoreVector3.create(sign, 0, 0),
    ),
    extent: null,
    travel: EQUINE_STIRRUP_HANG,
    reverse: EQUINE_STIRRUP_HANG,
    parts: plumb,
    rides: length,
    follows: { type: "ratio", id: swing, ratio: -1 },
  });
  builder.affordance({
    id: `${side}Stirrup`,
    kind: "stirrup",
    materialPart: prefix,
    frame: AutoMovieArchetypeFrame.upright(tread),
    extent: null,
    width,
    depth: EQUINE_STIRRUP_TREAD.depth,
    length: drop,
    rides: level,
  });
}
