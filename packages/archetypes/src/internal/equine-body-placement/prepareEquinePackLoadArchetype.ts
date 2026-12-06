import type { IAutoMovieAffordance, IAutoMovieTransform } from "@automovie/interface";

import type { AutoMovieArchetype } from "../../core/AutoMovieArchetype";

import { AutoMovieArchetypeBuilder } from "../../core/AutoMovieArchetypeBuilder";

import { AutoMovieArchetypeDrawSession } from "../../core/AutoMovieArchetypeDrawSession";

import { AutoMovieArchetypeFrame } from "../../core/AutoMovieArchetypeFrame";

import { AutoMovieArchetypeRefusal } from "../../core/AutoMovieArchetypeRefusal";

import type { AutoMovieArchetypeRide } from "../../core/AutoMovieArchetypeRide";

import { type AutoMovieArchetypeEquine } from "../../animals/AutoMovieArchetypeEquine";

import { AutoMovieArchetypeEquinePackLoad } from "../../animals/AutoMovieArchetypeEquinePackLoad";

/**
 * Two side loads hung on a pack saddle's load contacts: a box against each
 * side, its inner face on the pad's outer face at the contact frame, carried
 * with the trunk wherever the pack horse's ride takes it.
 */
export function prepareEquinePackLoadArchetype(
  horse: AutoMovieArchetype<
    AutoMovieArchetypeEquine.Affordance,
    AutoMovieArchetypeEquine.Dimension
  >,
  load: AutoMovieArchetypeEquinePackLoad.ILoad,
): AutoMovieArchetypeEquinePackLoad.IPrepared {
  function refuse(axis: string, value: unknown, reason: string): never {
    throw new AutoMovieArchetypeRefusal({
      kind: "parameter",
      archetype: horse.archetype,
      axis,
      value,
      feasible: null,
      reason,
      fix: "Hang loads that fit the pack saddle's pads on a horse under a pack saddle.",
    });
  }
  for (const key of ["length", "height", "thickness", "mass"] as const)
    if (load[key] <= 0) refuse(`load.${key}`, load[key], "must be positive");
  const models: Record<
    AutoMovieArchetypeEquinePackLoad.Side,
    AutoMovieArchetype<"base", never>
  > = {
    leftLoad: box("leftLoad"),
    rightLoad: box("rightLoad"),
  };
  return {
    models,
    at: (
      sample: AutoMovieArchetypeRide.ISample<
        AutoMovieArchetypeEquine.Affordance,
        AutoMovieArchetypeEquine.Dimension
      >,
    ): Record<
      AutoMovieArchetypeEquinePackLoad.Side,
      IAutoMovieTransform
    > => ({
      leftLoad: AutoMovieArchetypeFrame.compose(
        sample.placement,
        sample.archetype.affordance("leftLoad").frame,
      ),
      rightLoad: AutoMovieArchetypeFrame.compose(
        sample.placement,
        sample.archetype.affordance("rightLoad").frame,
      ),
    }),
  };

  /**
   * One side's box, admitted against its pad, with its inner face's centre at
   * its model origin.
   */
  function box(
    side: AutoMovieArchetypeEquinePackLoad.Side,
  ): AutoMovieArchetype<"base", never> {
    if (
      !horse.affordances.some(
        (a: IAutoMovieAffordance): boolean => a.id === side,
      )
    )
      refuse(
        "tack",
        horse.name,
        `the horse has no ${side} contact of a pack saddle`,
      );
    const pad: IAutoMovieAffordance = horse.affordance(side);
    if (pad.width === undefined || pad.depth === undefined)
      refuse("tack", side, "the load contact declares no pad extent");
    if (load.length > pad.width!)
      refuse(
        "load.length",
        load.length,
        `longer than the ${pad.width} m pad along the back`,
      );
    if (load.height > pad.depth!)
      refuse(
        "load.height",
        load.height,
        `taller than the ${pad.depth} m pad down the side`,
      );
    return new AutoMovieArchetypeBuilder<"base", never>({
      material: "wood",
      name: "pack load",
      draw: new AutoMovieArchetypeDrawSession<never>(
        "packLoad",
        {},
        undefined,
      ),
    })
      .box(
        "load",
        { x: load.length, y: load.thickness, z: load.height },
        { x: 0, y: load.thickness / 2, z: 0 },
      )
      .affordance({
        id: "base",
        kind: "surface",
        frame: AutoMovieArchetypeFrame.upright({ x: 0, y: 0, z: 0 }),
        extent: null,
      })
      .build(load.mass);
  }
}
