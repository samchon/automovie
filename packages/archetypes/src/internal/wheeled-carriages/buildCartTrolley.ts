import { AutoMovieCoreVector3 } from "@automovie/core";

import type { AutoMovieArchetypeBuilder } from "../../core/AutoMovieArchetypeBuilder";
import { AutoMovieArchetypeFrame } from "../../core/AutoMovieArchetypeFrame";
import type { AutoMovieArchetypeCart } from "../../vehicles/land/AutoMovieArchetypeCart";

/**
 * Builds a shopping trolley: a basket over a chassis on four castors, pushed
 * by the one bar across its back.
 */
export function buildCartTrolley(
  builder: AutoMovieArchetypeBuilder<
    AutoMovieArchetypeCart.Affordance,
    AutoMovieArchetypeCart.Dimension
  >,
  d: Readonly<Partial<Record<AutoMovieArchetypeCart.Dimension, number>>>,
): void {
  const grip: number = d.gripDiameter! / 2;
  const wheel: number = d.wheelDiameter! / 2;
  const length: number = d.length!;
  const width: number = d.width!;
  const handleHeight: number = d.handleHeight!;
  const floor: number = d.wheelDiameter! + 0.3;
  builder.box(
    "basket",
    AutoMovieCoreVector3.create(
      width,
      handleHeight - 0.08 - floor,
      length - 0.15,
    ),
    AutoMovieCoreVector3.create(0, (handleHeight - 0.08 + floor) / 2, 0.075),
    { color: "#b9bcc0", density: 0.1 },
  );
  builder.box(
    "chassis",
    AutoMovieCoreVector3.create(width, 0.03, length - 0.15),
    AutoMovieCoreVector3.create(0, d.wheelDiameter! + 0.015, 0.075),
    { color: "#8a8d91" },
  );
  for (const [name, x, z] of [
    ["castor-front-left", 1, 1],
    ["castor-front-right", -1, 1],
    ["castor-rear-left", 1, -1],
    ["castor-rear-right", -1, -1],
  ] as const)
    builder.rod(
      name,
      wheel,
      AutoMovieCoreVector3.create(
        x * (width / 2 - 0.05) - 0.015,
        wheel,
        z * (length / 2 - 0.2) + 0.075,
      ),
      AutoMovieCoreVector3.create(
        x * (width / 2 - 0.05) + 0.015,
        wheel,
        z * (length / 2 - 0.2) + 0.075,
      ),
      { color: "#22262b" },
    );
  const bar: number = -length / 2 + grip;

  // What joins the three: an upright under each rear corner of the basket, and an arm from the basket's rear rim to each end of the bar.
  const back: number = -length / 2 + 0.15;
  for (const [side, sign] of [
    ["left", 1],
    ["right", -1],
  ] as const) {
    const x: number = sign * (width / 2 - grip);
    builder.rod(
      `upright-${side}`,
      grip,
      AutoMovieCoreVector3.create(x, d.wheelDiameter! + 0.03, back + grip),
      AutoMovieCoreVector3.create(x, floor, back + grip),
      { color: "#8a8d91" },
    );
    builder.rod(
      `arm-${side}`,
      grip,
      AutoMovieCoreVector3.create(x, handleHeight - 0.08, back),
      AutoMovieCoreVector3.create(x, handleHeight, bar),
      { color: "#8a8d91" },
    );
  }
  builder.rod(
    "handle",
    grip,
    AutoMovieCoreVector3.create(-width / 2, handleHeight, bar),
    AutoMovieCoreVector3.create(width / 2, handleHeight, bar),
    { color: "#c0392b" },
  );
  builder.affordance({
    id: "handle",
    kind: "bar",
    symmetry: "round",
    frame: AutoMovieArchetypeFrame.upright(
      AutoMovieCoreVector3.create(0, handleHeight, bar),
    ),
    extent: null,
    grip: "power",
    aperture: d.gripDiameter!,
    length: width,
  });
  for (const [id, sign] of [
    ["leftHandle", 1],
    ["rightHandle", -1],
  ] as const)
    builder.affordance({
      id,
      kind: "bar",
      symmetry: "round",
      frame: AutoMovieArchetypeFrame.upright(
        AutoMovieCoreVector3.create((sign * width) / 4, handleHeight, bar),
      ),
      extent: null,
      grip: "power",
      aperture: d.gripDiameter!,
      length: width / 2,
    });
  builder.affordance({
    id: "load",
    kind: "surface",
    frame: AutoMovieArchetypeFrame.upright(
      AutoMovieCoreVector3.create(0, floor, 0.075),
    ),
    extent: null,
    width,
    depth: length - 0.15,
  });
}
