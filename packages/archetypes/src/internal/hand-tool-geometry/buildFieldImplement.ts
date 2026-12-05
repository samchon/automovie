import { AutoMovieEngineVector3 } from "@automovie/engine";

import type { AutoMovieArchetypeBuilder } from "../../core/AutoMovieArchetypeBuilder";
import { AutoMovieArchetypeFrame } from "../../core/AutoMovieArchetypeFrame";
import type { AutoMovieArchetypeLongTool } from "../../props/AutoMovieArchetypeLongTool";
import { FIELD_IMPLEMENTS_ASH } from "./FIELD_IMPLEMENTS_ASH";
import { FIELD_IMPLEMENTS_HANDSPIKE } from "./FIELD_IMPLEMENTS_HANDSPIKE";
import { FIELD_IMPLEMENTS_HEAD_WOODS } from "./FIELD_IMPLEMENTS_HEAD_WOODS";
import { FIELD_IMPLEMENTS_SPONGE_RAMMER } from "./FIELD_IMPLEMENTS_SPONGE_RAMMER";
import { FIELD_IMPLEMENTS_WORM } from "./FIELD_IMPLEMENTS_WORM";

/**
 * Builds a 6-pdr field gun's long implement on the long tool's builder: a
 * sponge and rammer, a worm, or a trail handspike, standing along `+Y` from
 * its working end at the origin.
 *
 * A sponge and rammer's woollen sponge carries its read weight, and the staff
 * and the two heads share the rest by their volumes times their woods'
 * densities; a worm's iron and staff carry their read weights, the iron's
 * shared between its coil and its socket by their drawn volumes; a handspike
 * is one wood, its two tapers drawn as rods of their mean diameters.
 * Parameter builder: The long tool's builder.
 * Parameter kind: Which implement.
 * Parameter length: The implement's drawn length, metres.
 * Parameter radius: The staff's radius, metres; a handspike's comes from its
 * tapers instead.
 * Parameter mass: The implement's drawn mass, kilograms.
 */
export function buildFieldImplement(
  builder: AutoMovieArchetypeBuilder<
    AutoMovieArchetypeLongTool.Affordance,
    AutoMovieArchetypeLongTool.Dimension
  >,
  kind: "spongeRammer" | "worm" | "trailHandspike",
  length: number,
  radius: number,
  mass: number,
): void {
  const ash: string = "#c8a874";
  const iron: string = "#4a4d52";
  // The working end at the origin, facing down out of the tool.
  function end(direction: "normal" | "along"): void {
    builder.affordance({
      id: "face",
      kind: "surface",
      direction,
      frame: AutoMovieArchetypeFrame.facing(
        AutoMovieEngineVector3.create(0, 0, 0),
        AutoMovieEngineVector3.create(0, -1, 0),
        AutoMovieEngineVector3.create(1, 0, 0),
      ),
      extent: null,
    });
  }
  function shaft(from: number, to: number, wrap: number): void {
    builder.affordance({
      id: "shaft",
      kind: "bar",
      symmetry: "round",
      frame: AutoMovieArchetypeFrame.facing(
        AutoMovieEngineVector3.create(0, (from + to) / 2, 0),
        AutoMovieEngineVector3.create(0, 0, -1),
        AutoMovieEngineVector3.create(0, 1, 0),
      ),
      extent: null,
      grip: "two-hand",
      aperture: 2 * wrap,
      length: to - from,
    });
  }

  if (kind === "spongeRammer") {
    const head: number = FIELD_IMPLEMENTS_SPONGE_RAMMER.rammerDiameter / 2;
    const core: number = FIELD_IMPLEMENTS_SPONGE_RAMMER.spongeDiameter / 2;
    const top: number = length - FIELD_IMPLEMENTS_SPONGE_RAMMER.sponge;
    // The wood's weights by volume times density; the wool keeps its own read weight.
    const rammer: number =
      FIELD_IMPLEMENTS_HEAD_WOODS.rammer * Math.PI * head * head * FIELD_IMPLEMENTS_SPONGE_RAMMER.rammer;
    const staff: number =
      FIELD_IMPLEMENTS_ASH * Math.PI * radius * radius * (top - FIELD_IMPLEMENTS_SPONGE_RAMMER.rammer);
    const sponge: number =
      FIELD_IMPLEMENTS_HEAD_WOODS.sponge * Math.PI * core * core * FIELD_IMPLEMENTS_SPONGE_RAMMER.sponge;
    const wood: number =
      (mass - FIELD_IMPLEMENTS_SPONGE_RAMMER.wool) / (rammer + staff + sponge);
    builder.rod(
      "rammer",
      head,
      AutoMovieEngineVector3.create(0, 0, 0),
      AutoMovieEngineVector3.create(0, FIELD_IMPLEMENTS_SPONGE_RAMMER.rammer, 0),
      {
        color: ash,
        share: (wood * rammer) / mass,
      },
    );
    builder.rod(
      "staff",
      radius,
      AutoMovieEngineVector3.create(0, FIELD_IMPLEMENTS_SPONGE_RAMMER.rammer, 0),
      AutoMovieEngineVector3.create(0, top, 0),
      {
        color: ash,
        share: (wood * staff) / mass,
      },
    );
    builder.rod(
      "sponge",
      core + FIELD_IMPLEMENTS_SPONGE_RAMMER.loops,
      AutoMovieEngineVector3.create(0, top, 0),
      AutoMovieEngineVector3.create(0, length, 0),
      {
        color: "#3b3631",
        share: (wood * sponge + FIELD_IMPLEMENTS_SPONGE_RAMMER.wool) / mass,
      },
    );
    end("normal");
    shaft(FIELD_IMPLEMENTS_SPONGE_RAMMER.rammer, top, radius);
    builder.affordance({
      id: "tip",
      kind: "surface",
      direction: "along",
      frame: AutoMovieArchetypeFrame.upright(
        AutoMovieEngineVector3.create(0, length, 0),
      ),
      extent: null,
    });
    // The two heads by name, each facing out of its end: the rammer head
    // at the origin and the sponge at the far end.
    builder.affordance({
      id: "rammer",
      kind: "surface",
      direction: "normal",
      frame: AutoMovieArchetypeFrame.facing(
        AutoMovieEngineVector3.create(0, 0, 0),
        AutoMovieEngineVector3.create(0, -1, 0),
        AutoMovieEngineVector3.create(1, 0, 0),
      ),
      extent: null,
    });
    builder.affordance({
      id: "sponge",
      kind: "surface",
      direction: "normal",
      frame: AutoMovieArchetypeFrame.upright(
        AutoMovieEngineVector3.create(0, length, 0),
      ),
      extent: null,
    });
    return;
  }

  if (kind === "worm") {
    const coil: number = FIELD_IMPLEMENTS_WORM.iron - FIELD_IMPLEMENTS_WORM.socket;
    const circle: number = FIELD_IMPLEMENTS_WORM.circle / 2;
    const socket: number = FIELD_IMPLEMENTS_WORM.socketDiameter / 2;
    // The iron's read weight shared by the coil's and the socket's drawn volumes.
    const coilVolume: number = Math.PI * circle * circle * coil;
    const socketVolume: number = Math.PI * socket * socket * FIELD_IMPLEMENTS_WORM.socket;
    const ironShare: number =
      FIELD_IMPLEMENTS_WORM.wormMass / mass / (coilVolume + socketVolume);
    builder.rod(
      "coil",
      circle,
      AutoMovieEngineVector3.create(0, 0, 0),
      AutoMovieEngineVector3.create(0, coil, 0),
      {
        color: iron,
        share: ironShare * coilVolume,
      },
    );
    builder.rod(
      "socket",
      socket,
      AutoMovieEngineVector3.create(0, coil, 0),
      AutoMovieEngineVector3.create(0, FIELD_IMPLEMENTS_WORM.iron, 0),
      {
        color: iron,
        share: ironShare * socketVolume,
      },
    );
    builder.rod(
      "staff",
      radius,
      AutoMovieEngineVector3.create(0, FIELD_IMPLEMENTS_WORM.iron, 0),
      AutoMovieEngineVector3.create(0, length, 0),
      {
        color: ash,
        share: 1 - FIELD_IMPLEMENTS_WORM.wormMass / mass,
      },
    );
    end("along");
    shaft(FIELD_IMPLEMENTS_WORM.iron, length, radius);
    return;
  }
  const foot: number = (FIELD_IMPLEMENTS_HANDSPIKE.lower + FIELD_IMPLEMENTS_HANDSPIKE.largest) / 4;
  const lever: number = (FIELD_IMPLEMENTS_HANDSPIKE.largest + FIELD_IMPLEMENTS_HANDSPIKE.upper) / 4;
  builder.rod(
    "foot",
    foot,
    AutoMovieEngineVector3.create(0, 0, 0),
    AutoMovieEngineVector3.create(0, FIELD_IMPLEMENTS_HANDSPIKE.conical, 0),
    {
      color: "#b98d5b",
    },
  );
  builder.rod(
    "lever",
    lever,
    AutoMovieEngineVector3.create(0, FIELD_IMPLEMENTS_HANDSPIKE.conical, 0),
    AutoMovieEngineVector3.create(0, length, 0),
    {
      color: "#b98d5b",
    },
  );
  end("normal");
  shaft(FIELD_IMPLEMENTS_HANDSPIKE.conical, length, lever);
}
