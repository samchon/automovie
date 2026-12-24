import type { IAutoMovieRenderSubject } from "@automovie/interface";

import { AutoMovieFilmRenderNode } from "../../render/AutoMovieFilmRenderNode";
import type { IFrameDrawable } from "./IFrameDrawable";
import { measureDrawable } from "./measureDrawable";
import { measureEffect } from "./measureEffect";
import { measureFlame } from "./measureFlame";
import { measurePlanting } from "./measurePlanting";
import { measureSoftPanel } from "./measureSoftPanel";
import { measureWaterBody } from "./measureWaterBody";

/**
 * List all that a frame draws outside its scene nodes and instance sets. The
 * mask and the inventory read this one list, so a colour and a cost always name
 * the same owner. Only this function knows the lists by kind of a subject.
 */
export function listFrameDrawables(
  subject: IAutoMovieRenderSubject,
): IFrameDrawable[] {
  const list: IFrameDrawable[] = [];
  function add(
    id: string, kind: string, source: string, nodes: readonly string[],
    measure: IFrameDrawable["measure"],
    names: Partial<Pick<IFrameDrawable, "label" | "owner">> = {},
  ): void {
    list.push({
      id,
      kind,
      label: null,
      owner: null,
      ...names,
      source,
      nodes,
      measure,
    });
  }

  // Another phase of the inventory measures these.
  function elsewhere(): IFrameDrawable.IMeasure {
    return { costs: {}, materials: [], gap: null };
  }
  for (const { id } of subject.formations ?? []) {
    const name: string = AutoMovieFilmRenderNode.autoMovieFormationNodeName(id);
    add(name, "formation", `formations["${id}"]`, [name], elsewhere);
  }
  // A surface graphic paints its whole face, whatever its layers hold.
  for (const { node, surface } of subject.surfaceGraphics ?? []) {
    const name: string = AutoMovieFilmRenderNode.autoMovieSurfaceGraphicNodeName(
      node,
      surface,
    );
    add(
      name,
      "surface-graphic",
      `surfaceGraphics["${name}"]`,
      [name],
      elsewhere,
      { owner: `node:${node}` },
    );
  }

  // The mesh of an effect draws in the mask only the particles that hide most
  // of what is behind them.
  for (const effect of subject.effects ?? []) {
    const id: string = `effect:${effect.id}`;
    add(
      id,
      "effect",
      `effects["${effect.id}"]`,
      [AutoMovieFilmRenderNode.autoMovieEffectNodeName(effect.zone, effect.id)],
      (): IFrameDrawable.IMeasure => measureEffect(id, effect),
      { label: effect.kind },
    );
  }
  for (const panel of subject.softBodies ?? []) {
    const id: string = `soft-body:${panel.domain.id}`;
    add(
      id,
      "soft-body",
      `softBodies["${panel.domain.id}"]`,
      [AutoMovieFilmRenderNode.autoMovieSoftBodyNodeName(panel.domain.id)],
      (): IFrameDrawable.IMeasure => measureSoftPanel(id, panel),
      { owner: panel.owner },
    );
  }
  // The group of a bed holds its wood and its leaves, so both take one colour.
  for (const planting of subject.plantings ?? []) {
    const id: string = `planting:${planting.cluster.id}`;
    add(
      id,
      "planting",
      `plantings["${planting.cluster.id}"]`,
      [AutoMovieFilmRenderNode.autoMoviePlantingNodeName(planting.cluster.id)],
      (): IFrameDrawable.IMeasure => measurePlanting(id, planting),
      { owner: planting.owner },
    );
  }
  // The free surface of a bound domain is named after the domain, not the body.
  for (const body of subject.waterBodies ?? []) {
    const id: string = `water-body:${body.id}`;
    add(
      id,
      "water-body",
      `waterBodies["${body.id}"]`,
      body.domain === null
        ? body.nodes
        : [
            ...body.nodes,
            AutoMovieFilmRenderNode.autoMovieFluidSurfaceNodeName(
              body.domain.id,
            ),
          ],
      (): IFrameDrawable.IMeasure => measureWaterBody(id, body),
      { owner: body.owner },
    );
  }
  for (const cue of subject.flames ?? []) {
    const name: string = AutoMovieFilmRenderNode.autoMovieFlameNodeName(
      cue.node,
      cue.id,
    );
    add(
      name,
      "flame",
      `flames["${cue.id}"]`,
      [name],
      (): IFrameDrawable.IMeasure => measureFlame(name, cue),
      { label: cue.size.kind, owner: `node:${cue.node}` },
    );
  }
  for (const drawable of subject.drawables ?? [])
    add(drawable.id, drawable.kind, `drawables["${drawable.id}"]`, drawable.nodes,
      (): IFrameDrawable.IMeasure => measureDrawable(drawable), { label: drawable.label, owner: drawable.owner });
  return list;
}
