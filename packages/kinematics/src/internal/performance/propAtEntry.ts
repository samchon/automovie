import {
  AutoMovieGeometryQuaternion as Q,
  AutoMovieGeometryRigidTransform as Rigid,
  AutoMovieGeometryVector3 as V,
} from "@automovie/geometry";
import type { AutoMovieHumanSide, IAutoMovieRigidTransform as Frame } from "@automovie/interface";

import type { IHumanAction } from "../human-action/IHumanAction";
import type { IHumanSelection } from "../human-selection/IHumanSelection";
import type { IAimedPoint } from "./IAimedPoint";
import type { IClockAttachment } from "./IClockAttachment";
import type { IClockFacts } from "./IClockFacts";
import type { IPerformanceCall } from "./IPerformanceCall";
import { aimedPoint } from "./aimedPoint";
import { bodyAtEntry } from "./bodyAtEntry";
import { composedAtEntry } from "./composedAtEntry";
import { gripAtEntry } from "./gripAtEntry";
import { movesProp } from "./movesProp";

/**
 * Where a prop is as an action opens, from what moved it before.
 *
 * Nothing moved it: it is where the performance staged it, on its mount, its
 * wearer or its holder. A hand holds it: it is at that hand. Its last change was
 * a finished set-down on a known place: it is there. Otherwise nobody can say
 * before the bodies are solved, and the place is undefined.
 */
export function propAtEntry(
  { entity, site }: Omit<Extract<IAimedPoint, { type: "prop" }>, "type">,
  call: IPerformanceCall,
  selection: IHumanSelection,
  /** Props whose place is being resolved through this one. */
  chain: readonly string[] = [],
): { readonly frame: Frame; readonly aperture?: number } | undefined {
  type ISite = Omit<NonNullable<IClockFacts["targets"]>[number], "id" | "fixed">;
  const { start } = selection;
  const attachment: IClockAttachment | undefined = call.facts?.attachments?.find((item) => item.id === entity);
  function find(name: string | undefined): NonNullable<IClockFacts["targets"]>[number] | undefined {
    return call.facts?.targets?.find((item) => item.id === entity && item.site === name);
  }
  /** A site in the prop, or in the world as staged for a prop that nothing carried. */
  function local(name: string | undefined): ISite | undefined {
    if (!attachment) return find(name);
    return name === undefined ? { frame: { position: V.create(), rotation: Q.identity() } } : attachment.sites.find((item) => item.id === name);
  }
  const wanted: ISite | undefined = local(site);
  if (!wanted || chain.includes(entity)) return undefined;
  if (!attachment && find(site)!.fixed) return wanted;
  if (selection.handled?.(entity, start) === false) return undefined;

  const earlier: IHumanAction[] = selection.previous.filter(({ row }) => row.entry < start)
    .sort((a, b) => a.row.entry - b.row.entry);
  let last: IHumanAction | undefined;
  for (const item of earlier) {
    if (item.score?.prop === entity && site !== undefined) return undefined;
    for (const part of item.parts) {
      const change: ReturnType<typeof movesProp> = movesProp(part, entity);
      if (change === "joints" && site !== undefined) return undefined;
      if (change !== "place") continue;
      // A hand that closes as this action opens has not carried the prop yet.
      if (part.type === "gripOn" && !happened(item, part.props.time, false)) continue;
      last = item;
    }
  }
  function happened({ row }: IHumanAction, name: string, inclusive: boolean): boolean {
    const second: number | undefined = row.instants.find((item) => item.name === name)?.filmSecond;
    return second !== undefined && second <= row.interval.end && (second < start || (inclusive && second === start));
  }
  /** Put one site of the prop on a frame of the world. */
  function put(name: string | undefined, world: Frame | undefined): ReturnType<typeof propAtEntry> {
    const held: ISite | undefined = local(name);
    return held && world && { ...wanted, frame: Rigid.prepareCompose(Rigid.prepareParent(held.frame)(world))(wanted!.frame) };
  }
  function gripped(holder: string, side: AutoMovieHumanSide): Frame | undefined {
    return bodyAtEntry(holder, call, selection)?.site(side === "left" ? "gripLeft" : "gripRight");
  }

  const hold: IClockAttachment["hold"] | undefined = attachment?.hold;
  if (!last) {
    if (!hold) return wanted;
    if (hold.type === "fitted") return undefined;
    if (hold.type === "grip") {
      const hand: Frame | undefined = gripped(hold.subject, hold.side);
      return hand && { ...wanted, frame: Rigid.prepareCompose(Rigid.prepareParent(hold.frame)(hand))(wanted.frame) };
    }
    const seat: Frame | undefined = hold.type === "worn" ? bodyAtEntry(hold.subject, call, selection)?.site(hold.bone)
      : propAtEntry({ entity: hold.prop, site: hold.site }, call, selection, [...chain, entity])?.frame;
    return seat && put(undefined, Rigid.prepareCompose(seat)(hold.frame));
  }
  const holders: Set<string> = new Set([call.performer, ...earlier.filter(({ parts }) =>
    parts.some((part) => movesProp(part, entity))).map(({ row }) => row.performer)]);
  if (hold?.type === "grip") holders.add(hold.subject);
  for (const holder of holders) for (const side of ["left", "right"] as const) {
    if (!selection.hands(holder)[side].has(entity)) continue;
    const held = selection.props.find(({ id }) => id === entity)?.held;
    const grip: string | undefined = gripAtEntry(earlier, entity, holder, side,
      held?.subject === holder && held.side === side ? held.site : undefined);
    return grip === undefined ? undefined : put(grip, gripped(holder, side));
  }
  for (const part of last.parts) if (part.type === "custodyPlace" && part.props.prop === entity) {
    const { target, time, holdEnd, via } = part.props;
    if (target.type !== "rest" || !happened(last, holdEnd ?? time, true)) return undefined;
    const on: IAimedPoint | undefined = aimedPoint(target.on);
    const carrier = (other: string, name?: string): Frame | undefined =>
      propAtEntry({ entity: other, site: name }, call, selection, [...chain, entity])?.frame;
    if (on?.type === "world") return put(via, on.frame);
    if (on?.type === "prop") return put(via, carrier(on.entity, on.site));
    // What rests on a body went on with it, and nobody can say where to.
    return on?.type === "composed" ? put(via, composedAtEntry(on, last.row.performer, call, carrier, () => undefined)) : undefined;
  }
  return undefined;
}
