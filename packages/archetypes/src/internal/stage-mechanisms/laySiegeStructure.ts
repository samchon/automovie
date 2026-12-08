import { AutoMovieEngineVector3 } from "@automovie/engine";
import type { IAutoMovieVector3 } from "@automovie/interface";

import type { AutoMovieArchetypeBuilder } from "../../core/AutoMovieArchetypeBuilder";
import { AutoMovieArchetypeUnits } from "../../core/AutoMovieArchetypeUnits";
import type { AutoMovieArchetypeSiegeEngine } from "../../weapons/AutoMovieArchetypeSiegeEngine";
import type { ISiegeStructureBox } from "./ISiegeStructureBox";
import type { SIEGE_ARM_ESTIMATES } from "./SIEGE_ARM_ESTIMATES";
import { SIEGE_STRUCTURE_CORD_RADIUS } from "./SIEGE_STRUCTURE_CORD_RADIUS";
import { boxSiegeClearance } from "./boxSiegeClearance";
import { cradleSiegeStructure } from "./cradleSiegeStructure";
import { cylinderSiegeClearance } from "./cylinderSiegeClearance";

/**
 * Construct connected fittings inside the existing authored section
 * envelopes.
 *
 * @param builder Engine with its base/posts/arm and kind's contacts recorded.
 * @param d Existing drawn SI dimensions; no dimension is drawn here.
 * @param e Existing authored post/beam/box and control sizes.
 * @param counterweight Whether the short end carries its existing hanging box.
 * @param armRadius The complete tip assembly's admitted section radius.
 */
export function laySiegeStructure(
  builder: AutoMovieArchetypeBuilder<
    AutoMovieArchetypeSiegeEngine.Affordance,
    AutoMovieArchetypeSiegeEngine.Dimension
  >,
  d: Readonly<
    Partial<Record<AutoMovieArchetypeSiegeEngine.Dimension, number>>
  >,
  e: typeof SIEGE_ARM_ESTIMATES,
  counterweight: boolean,
  armRadius: number,
): void {
  const wood: AutoMovieArchetypeBuilder.IOptions = { color: "#6b5a3e" };
  const iron: AutoMovieArchetypeBuilder.IOptions = { color: "#5a5a5a" };
  const cord: AutoMovieArchetypeBuilder.IOptions = { color: "#645139" };
  const axle: number = d.axleHeight!;
  const width: number = d.frameWidth!;
  const long: number = d.armLength!;
  const stock: number = e.pin.aperture / 2;
  const socket: IAutoMovieVector3 = AutoMovieEngineVector3.create(
    0,
    axle + armRadius,
    long,
  );
  const shaftRadius: number = Math.min(e.post / 2, armRadius);
  const first: number = -d.cocked!;
  const last: number = d.reach!;

  rod(
    "axle",
    shaftRadius,
    AutoMovieEngineVector3.create(-(width + e.post) / 2, axle, 0),
    AutoMovieEngineVector3.create((width + e.post) / 2, axle, 0),
    wood,
    "arm",
  );
  if (counterweight)
    rod(
      "counterweight-axle",
      shaftRadius,
      AutoMovieEngineVector3.create(-e.box / 2, axle, -d.shortArm!),
      AutoMovieEngineVector3.create(e.box / 2, axle, -d.shortArm!),
      iron,
      "arm",
    );

  for (const box of cradleSiegeStructure(axle, long, armRadius)) {
    admit(box.id, boxSiegeClearance(box.at, box.size, axle, first, last));
    builder.box(box.id, box.size, box.at, cord);
  }
  for (const [side, sign] of [
    ["left", 1],
    ["right", -1],
  ] as const) {
    const from: IAutoMovieVector3 = AutoMovieEngineVector3.create(
      sign * armRadius,
      axle,
      long,
    );
    const to: IAutoMovieVector3 = AutoMovieEngineVector3.create(
      sign * armRadius,
      socket.y,
      long,
    );
    admit(
      `sling-${side}`,
      cylinderSiegeClearance(
        from,
        to,
        SIEGE_STRUCTURE_CORD_RADIUS,
        axle,
        first,
        last,
      ),
    );
    builder.span(
      `sling-${side}`,
      builder.anchor("arm", from),
      builder.anchor("pouch", to),
      SIEGE_STRUCTURE_CORD_RADIUS,
      cord,
    );
  }

  // A crosshead supports the extracted control on two beds. Their open
  // centre clears the drawbar that slopes below the pin on the trebuchet.
  const guideStart: number = long - e.pin.length / 2;
  const guideEnd: number = long + e.pin.pull + e.pin.length / 2;
  const bedTop: number = e.beam - stock;
  const bedWidth: number = e.beam / 2 + stock;
  const railHeight: number = e.beam / 2;
  const railRadius: number = Math.min(e.post / 2, bedTop - railHeight);
  for (const sign of [-1, 1] as const) {
    const bed: ISiegeStructureBox = {
      id: `release-bed-${sign}`,
      size: AutoMovieEngineVector3.create(
        bedWidth,
        2 * stock,
        guideEnd - guideStart,
      ),
      at: AutoMovieEngineVector3.create(
        sign * (stock + bedWidth / 2),
        bedTop - stock,
        (guideStart + guideEnd) / 2,
      ),
    };
    admit(bed.id, boxSiegeClearance(bed.at, bed.size, 0, 0, 0));
    builder.box(bed.id, bed.size, bed.at, wood);
  }
  rod(
    "release-carriage",
    stock,
    AutoMovieEngineVector3.create(-e.beam / 2, e.beam, long),
    AutoMovieEngineVector3.create(e.beam / 2, e.beam, long),
    iron,
    "frame",
  );

  // The trestle connects this whole fixed channel back to the original base.
  // Its round stock fits below the same carriage support plane as the beds.
  for (const [side, sign] of [
    ["left", 1],
    ["right", -1],
  ] as const)
    rod(
      `release-rail-${side}`,
      railRadius,
      AutoMovieEngineVector3.create(
        (sign * e.beam) / 2,
        railHeight,
        long / 2,
      ),
      AutoMovieEngineVector3.create(
        (sign * e.beam) / 2,
        railHeight,
        guideEnd,
      ),
      wood,
      "frame",
    );
  rod(
    "release-crossbar",
    railRadius,
    AutoMovieEngineVector3.create(-e.beam / 2, railHeight, guideEnd),
    AutoMovieEngineVector3.create(e.beam / 2, railHeight, guideEnd),
    wood,
    "frame",
  );
  rod(
    "release-pin",
    stock,
    AutoMovieEngineVector3.create(0, e.beam, long - e.pin.length / 2),
    AutoMovieEngineVector3.create(0, e.beam, long + e.pin.length / 2),
    iron,
    "frame",
  );
  const cocked: number = -d.cocked! * AutoMovieArchetypeUnits.DEGREE;
  rod(
    "release-link",
    stock,
    AutoMovieEngineVector3.create(0, e.beam, long),
    AutoMovieEngineVector3.create(
      0,
      axle + long * Math.sin(cocked),
      long * Math.cos(cocked),
    ),
    iron,
    "frame",
  );
  for (const sign of [-1, 1] as const)
    rod(
      `release-guide-${sign}`,
      stock,
      AutoMovieEngineVector3.create(
        sign * (e.beam / 2 + stock),
        e.beam,
        guideStart,
      ),
      AutoMovieEngineVector3.create(
        sign * (e.beam / 2 + stock),
        e.beam,
        guideEnd,
      ),
      iron,
      "frame",
    );

  const crankX: number = width / 2 + e.post;
  rod(
    "winch-shaft",
    stock,
    AutoMovieEngineVector3.create(-crankX, e.winch, 0),
    AutoMovieEngineVector3.create(crankX, e.winch, 0),
    iron,
    "winch",
  );
  rod(
    "winch-drum",
    e.beam / 2,
    AutoMovieEngineVector3.create(-(width - e.post) / 2, e.winch, 0),
    AutoMovieEngineVector3.create((width - e.post) / 2, e.winch, 0),
    wood,
    "winch",
  );
  rod(
    "winch-crank",
    stock,
    AutoMovieEngineVector3.create(crankX, e.winch, 0),
    AutoMovieEngineVector3.create(crankX, e.winch + d.winchRadius!, 0),
    iron,
    "winch",
  );
  rod(
    "winch-grip",
    stock,
    AutoMovieEngineVector3.create(crankX, e.winch + d.winchRadius!, 0),
    AutoMovieEngineVector3.create(
      crankX + e.pin.length,
      e.winch + d.winchRadius!,
      0,
    ),
    wood,
    "winch",
  );

  /**
   * Each real rod is admitted in its carrier's complete angle domain.
   */
  function rod(
    id: string,
    radius: number,
    from: IAutoMovieVector3,
    to: IAutoMovieVector3,
    options: AutoMovieArchetypeBuilder.IOptions,
    carrier: "arm" | "frame" | "winch",
  ): void {
    const pivot: number =
      carrier === "arm" ? axle : carrier === "winch" ? e.winch : 0;
    const ratio: number =
      carrier === "winch" ? d.winchRatio! : carrier === "arm" ? 1 : 0;
    admit(
      id,
      cylinderSiegeClearance(
        from,
        to,
        radius,
        pivot,
        first * ratio,
        last * ratio,
      ),
    );
    builder.rod(id, radius, from, to, options);
  }

  /**
   * A negative lower support is a real construction refusal, without a gap
   * tolerance.
   */
  function admit(id: string, minimum: number): void {
    if (minimum < 0)
      throw new RangeError(
        `Siege ${id} crosses its declared floor over the angle domain`,
      );
  }
}
