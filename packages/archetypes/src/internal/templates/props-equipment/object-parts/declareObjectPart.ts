import type {
  IAutoMovieModelDeclaration,
  IAutoMoviePartAssembly,
  IAutoMoviePartAxis,
  IAutoMoviePartFixed,
  IAutoMoviePartPort,
  IAutoMoviePartRef,
  IAutoMoviePartSurface,
  IAutoMoviePartUse,
} from "@automovie/interface";

import { AutoMovieArchetypeShell } from "../../../../templates/mechanisms/AutoMovieArchetypeShell";
import { AutoMovieArchetypePart } from "../../../../primitives/assembly/AutoMovieArchetypePart";
import type { IAutoMovieArchetypeMounted } from "../../../../templates/mechanisms/IAutoMovieArchetypeMounted";
import { asPartUse } from "../part-templates/asPartUse";
import { MOST_COPIES } from "../authored-measures/MOST_COPIES";
import { statedCounts } from "../part-templates/statedCounts";
import type { IObjectPart } from "./IObjectPart";
import { pieceLeaf } from "./pieceLeaf";
import { placedPort } from "./placedPort";
import { placedSurface } from "./placedSurface";

/**
 * Declare an object from pieces, moving groups and supplied parts in their carriers' frames.
 *
 * A moving group is an empty frame whose joint ports have the same place on both sides, so
 * what it carries keeps the object's coordinates and nothing has to be converted.
 */
export function declareObjectPart(input: IObjectPart): IAutoMoviePartAssembly {
  const assembly = AutoMovieArchetypePart.assemble({
    base: OBJECT,
    ...bodyOf(input, false),
    ...(input.kg !== undefined && input.kg !== "allocated" ? { totalKg: input.kg } : {}),
    ...(input.lines !== undefined ? { lines: input.lines } : {}),
    ...(input.bends !== undefined ? { bends: input.bends } : {}),
  });
  return input.counts === undefined
    ? assembly
    : statedCounts(assembly, OBJECT, input.counts);
}

/** A member may attach ports to a carrier supplied by the enclosing assembly or a previous copy. */
function bodyOf(input: IObjectPart, member: boolean) {
  const uses: Record<string, IAutoMoviePartUse> = {};
  const joins: Record<string, IAutoMoviePartFixed | IAutoMoviePartAxis> = {};
  const controls: Record<string, IAutoMoviePartAssembly.Control> = {};
  const ports: Record<string, IAutoMoviePartRef> = member ? {} : {
    base: AutoMovieArchetypePart.ref(OBJECT, "base"),
  };
  const sites: Record<string, IAutoMoviePartRef> = {};
  const bands: Record<string, NonNullable<IAutoMoviePartAssembly["bands"]>[string]> = {};
  const childPorts: Record<string, IFrame["ports"]> = {};
  const childSites: Record<string, IFrame["sites"]> = {};
  const frames: Record<string, IFrame> = member ? {} : {
    [OBJECT]: { ports: { base: placedPort({}) }, sites: {} },
  };
  const fixed = Object.entries(input.fixed ?? {});
  for (const [name] of fixed)
    frames[frameOf(name)] = { ports: { base: placedPort({}) }, sites: {} };
  const moves = Object.entries(input.moves ?? {});
  for (const [name, move] of moves)
    frames[frameOf(name)] = { ports: { base: placedPort(move) }, sites: {} };
  const carry = (name: string, placed: IObjectPart.IPlaced): IAutoMoviePartRef => {
    const owner: string = frameOf(placed.on);
    // An unknown carrier stays in the reference, and the compiler names it.
    if (frames[owner] !== undefined) frames[owner].ports[name] = placedPort(placed);
    else if (member) (childPorts[owner] ??= {})[name] = placedPort(placed);
    return AutoMovieArchetypePart.ref(owner, name);
  };

  for (const [name, place] of fixed)
    joins[name] = AutoMovieArchetypePart.fixed(
      carry(`mount:${name}`, place),
      AutoMovieArchetypePart.ref(frameOf(name), "base"),
    );
  for (const [name, move] of moves) {
    const from: IAutoMoviePartRef = carry(`joint:${name}`, move);
    joins[name] = {
      type: move.type,
      from,
      to: AutoMovieArchetypePart.ref(frameOf(name), "base"),
      range: move.range,
      ...(move.stop === undefined ? {} : {
        stops: [{
          point: carry(`stop:${name}`, { on: move.stop.coupledOn ?? name, at: move.stop.point }),
          ...(move.stop.coupledOn === undefined ? {} : { coupled: true as const }),
          plane: carry(`plane:${name}`, { ...move.stop.plane, on: move.on }),
        }],
      }),
      ...(move.home !== undefined ? { home: move.home } : {}),
      ...(move.drive !== undefined ? { drive: move.drive } : {}),
    };
    controls[move.control ?? name] = { joint: name };
  }
  const panels: Record<string, IAutoMovieArchetypeMounted.IFixed> = {};
  const attachments: typeof joins = input.panels === undefined ? joins : {};
  for (const [name, piece] of Object.entries(input.pieces)) {
    uses[name] = AutoMovieArchetypePart.use(pieceLeaf(piece, input.kg !== undefined), piece.sizing);
    // The least key places a limp piece, so its pins come after its mount.
    const carried = piece.holdTurn === undefined ? piece : { ...piece, turn: piece.holdTurn };
    const at = piece.from ?? carry(`piece:${name}`, carried);
    const joinName = `${name}Mount`;
    if (input.panels?.includes(name))
      panels[name] = { part: uses[name]!, at, demand: { mount: "base" }, joinName };
    else
      attachments[joinName] = AutoMovieArchetypePart.fixed(at, AutoMovieArchetypePart.ref(name, "base"));
    for (const [pin, { at, on = piece.on }] of Object.entries(piece.pins ?? {}))
      attachments[`${name}Mount:${pin}`] = AutoMovieArchetypePart.fixed(
        carry(`pin:${name}:${pin}`, { ...piece, at, on }),
        AutoMovieArchetypePart.ref(name, pin),
      );
    for (const key of Object.keys(piece.sites ?? {}))
      sites[key] = AutoMovieArchetypePart.ref(name, key);
    if (piece.form !== undefined)
      controls[piece.form.control] = AutoMovieArchetypePart.ref(name, piece.form.control);
  }
  for (const [name, component] of Object.entries(input.components ?? {})) {
    uses[name] = asPartUse(component.part);
    attachments[`${name}Mount`] = AutoMovieArchetypePart.fixed(
      carry(`component:${name}`, component),
      AutoMovieArchetypePart.ref(name, "base"),
    );
    for (const [key, own] of Object.entries(component.sites ?? {}))
      sites[key] = AutoMovieArchetypePart.ref(name, own);
    for (const [key, own] of Object.entries(component.controls ?? {}))
      controls[key] = AutoMovieArchetypePart.ref(name, own);
    for (const [key, own] of Object.entries(component.ports ?? {}))
      ports[key] = AutoMovieArchetypePart.ref(name, own);
    for (const [key, own] of Object.entries(component.bands ?? {}))
      bands[key] = AutoMovieArchetypePart.ref(name, own);
  }
  // The frame of a hinge has the hinge's own axis, so the two axes never part.
  for (const [name, band] of Object.entries(input.bands ?? {}))
    bands[name] = {
      at: AutoMovieArchetypePart.ref(frameOf(band.on), "base"),
      axis: { joint: band.on },
      coaxialGap: 0,
      coaxialAngle: 0,
      radius: band.radius,
      interval: band.interval,
      material: band.matter,
    };
  for (const [name, port] of Object.entries(input.ports ?? {}))
    ports[name] = carry(name, port);
  for (const [name, site] of Object.entries(input.sites ?? {})) {
    const owner: string = frameOf(site.on);
    if (frames[owner] !== undefined) frames[owner].sites[name] = placedSurface(site);
    else if (member) (childSites[owner] ??= {})[name] = placedSurface(site);
    sites[name] = AutoMovieArchetypePart.ref(owner, name);
  }
  for (const { id } of input.rig?.channels ?? []) controls[id] = { channel: id };
  for (const [name, frame] of Object.entries(frames))
    uses[name] = AutoMovieArchetypePart.use(
      AutoMovieArchetypePart.frame(frame.ports, frame.sites),
    );

  if (input.panels !== undefined) {
    const shell = AutoMovieArchetypeShell.part({ base: OBJECT, body: uses[OBJECT]!, panels });
    Object.assign(uses, shell.uses);
    Object.assign(joins, shell.joins, attachments);
  }

  return {
    uses, joins, ports, controls, sites,
    ...(member ? { childPorts, childSites } : {}),
    ...(Object.keys(bands).length > 0 ? { bands } : {}),
    ...(input.rig !== undefined ? { rig: input.rig } : {}),
    ...(input.outputs !== undefined ? { outputs: input.outputs } : {}),
    ...(input.groups && { groups: input.groups.map((group) => groupOf(group, input.kg !== undefined)) }),
  };
}

type Group = NonNullable<IAutoMoviePartAssembly["groups"]>[number];

/** Name the frames and pieces of each branch once. The compiler selects the branches and copies. */
function groupOf(group: IObjectPart.IGroup, allocated: boolean): Group {
  const body = ({
    pieces = {}, fixed, moves, components, sites, ports, outputs, rig, groups, ...additions
  }: IObjectPart.IGroupBody): IAutoMoviePartAssembly.IGroupBody => ({
    ...bodyOf({
      pieces, fixed, moves, components, sites, ports, outputs, rig, groups,
      kg: allocated ? "allocated" : undefined,
    }, true),
    ...additions,
  });
  const {
    each, atFirst, atSecond, afterFirst, beforeLast, atLast, empty, even, odd, cycle, sections,
    evenCount, oddCount, firstHalf, atMiddle, lastHalf, whenReflected, ...range
  } = group;
  return {
    ...range,
    count: { most: MOST_COPIES, ...range.count },
    ...(evenCount && { evenCount: body(evenCount) }),
    ...(oddCount && { oddCount: body(oddCount) }),
    ...(whenReflected && { whenReflected: body(whenReflected) }),
    ...(each && { each: body(each) }),
    ...(atFirst && { atFirst: body(atFirst) }),
    ...(atSecond && { atSecond: body(atSecond) }),
    ...(firstHalf && { firstHalf: body(firstHalf) }),
    ...(atMiddle && { atMiddle: body(atMiddle) }),
    ...(lastHalf && { lastHalf: body(lastHalf) }),
    ...(afterFirst && { afterFirst: body(afterFirst) }),
    ...(beforeLast && { beforeLast: body(beforeLast) }),
    ...(atLast && { atLast: body(atLast) }),
    ...(empty && { empty: body(empty) }),
    ...(even && { even: body(even) }),
    ...(odd && { odd: body(odd) }),
    ...(cycle && { cycle: cycle.map(body) }),
    ...(sections && {
      sections: sections.map(({ count, each }) => ({ count, each: each.map(body) })),
    }),
  };
}

/** The use that carries everything that stands still. */
const OBJECT = "object";

interface IFrame {
  readonly ports: Record<string, IAutoMoviePartPort>;
  readonly sites: Record<
    string,
    IAutoMovieModelDeclaration.IBind<IAutoMoviePartSurface, string>
  >;
}

function frameOf(move: string | undefined): string {
  return move === undefined ? OBJECT : `${move}Frame`;
}
