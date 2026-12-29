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

import { AutoMovieArchetypeShell as Shell } from "../../templates/AutoMovieArchetypeShell";
import { AutoMovieArchetypePart } from "../../models/core/AutoMovieArchetypePart";
import type { IMountedPart } from "../templates/IMountedPart";
import { asPartUse } from "../part-templates/asPartUse";
import { statedCounts } from "../part-templates/statedCounts";
import type { IObjectPart } from "./IObjectPart";
import { pieceLeaf } from "./pieceLeaf";
import { placedPort } from "./placedPort";
import { placedSurface } from "./placedSurface";

/**
 * Declare an object from pieces, moving groups and supplied parts in one set of coordinates.
 *
 * A moving group is an empty frame whose joint ports have the same place on both sides, so
 * what it carries keeps the object's coordinates and nothing has to be converted.
 */
export function declareObjectPart(input: IObjectPart): IAutoMoviePartAssembly {
  const uses: Record<string, IAutoMoviePartUse> = {};
  const joins: Record<string, IAutoMoviePartFixed | IAutoMoviePartAxis> = {};
  const controls: Record<string, IAutoMoviePartAssembly.Control> = {};
  const ports: Record<string, IAutoMoviePartRef> = {
    base: AutoMovieArchetypePart.ref(OBJECT, "base"),
  };
  const sites: Record<string, IAutoMoviePartRef> = {};
  const bands: Record<string, NonNullable<IAutoMoviePartAssembly["bands"]>[string]> = {};
  const frames: Record<string, IFrame> = {
    [OBJECT]: { ports: { base: placedPort({}) }, sites: {} },
  };
  const moves = Object.entries(input.moves ?? {});
  for (const [name, move] of moves)
    frames[frameOf(name)] = { ports: { base: placedPort(move) }, sites: {} };
  const carry = (name: string, placed: IObjectPart.IPlaced): IAutoMoviePartRef => {
    const owner: string = frameOf(placed.on);
    // An unknown carrier stays in the reference, and the compiler names it.
    if (frames[owner] !== undefined) frames[owner].ports[name] = placedPort(placed);
    return AutoMovieArchetypePart.ref(owner, name);
  };

  for (const [name, move] of moves) {
    const from: IAutoMoviePartRef = carry(`joint:${name}`, move);
    joins[name] = {
      type: move.type,
      from,
      to: AutoMovieArchetypePart.ref(frameOf(name), "base"),
      range: move.range,
      ...(move.home !== undefined ? { home: move.home } : {}),
      ...(move.drive !== undefined ? { drive: move.drive } : {}),
    };
    controls[name] = { joint: name };
  }
  const panels: Record<string, IMountedPart> = {};
  const attachments: typeof joins = input.panels === undefined ? joins : {};
  for (const [name, piece] of Object.entries(input.pieces)) {
    uses[name] = AutoMovieArchetypePart.use(pieceLeaf(piece, input.kg !== undefined), piece.sizing);
    // The least key places a limp piece, so its pins come after its mount.
    const at = carry(`piece:${name}`, piece);
    const joinName = `${name}Mount`;
    if (input.panels?.includes(name))
      panels[name] = { part: uses[name]!, at, demand: { mount: "base" }, joinName };
    else
      attachments[joinName] = AutoMovieArchetypePart.fixed(at, AutoMovieArchetypePart.ref(name, "base"));
    for (const [pin, { at }] of Object.entries(piece.pins ?? {}))
      attachments[`${name}Mount:${pin}`] = AutoMovieArchetypePart.fixed(
        carry(`pin:${name}:${pin}`, { ...piece, at }),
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
    sites[name] = AutoMovieArchetypePart.ref(owner, name);
  }
  for (const { id } of input.rig?.channels ?? []) controls[id] = { channel: id };
  for (const [name, frame] of Object.entries(frames))
    uses[name] = AutoMovieArchetypePart.use(
      AutoMovieArchetypePart.frame(frame.ports, frame.sites),
    );

  if (input.panels !== undefined) {
    const shell = Shell.part({ base: OBJECT, body: uses[OBJECT]!, panels });
    Object.assign(uses, shell.uses);
    Object.assign(joins, shell.joins, attachments);
  }

  const assembly: IAutoMoviePartAssembly = AutoMovieArchetypePart.assemble({
    base: OBJECT,
    uses,
    joins,
    ports,
    controls,
    sites,
    ...(Object.keys(bands).length > 0 ? { bands } : {}),
    ...(input.kg !== undefined && input.kg !== "allocated" ? { totalKg: input.kg } : {}),
    ...(input.rig !== undefined ? { rig: input.rig } : {}),
    ...(input.outputs !== undefined ? { outputs: input.outputs } : {}),
  });
  return input.counts === undefined
    ? assembly
    : statedCounts(assembly, OBJECT, input.counts);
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
