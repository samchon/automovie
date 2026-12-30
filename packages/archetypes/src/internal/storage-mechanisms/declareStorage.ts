import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelDraw,
} from "@automovie/interface";

import type { AutoMovieArchetypeStorage } from "../../models/furniture/AutoMovieArchetypeStorage";
import { MOST_COPIES } from "../authored-measures/MOST_COPIES";
import { difference } from "../authored-measures/difference";
import { quantity } from "../authored-measures/quantity";
import { scaled } from "../authored-measures/scaled";
import { sum } from "../authored-measures/sum";
import { touching } from "../contact-surfaces/touching";
import type { IStorageCase } from "./IStorageCase";
import type { IStorageParts } from "./IStorageParts";
import { STORAGE_ROUGHNESS } from "./STORAGE_ROUGHNESS";
import { declareHollowCase } from "./declareHollowCase";
import { declareStorageDoors } from "./declareStorageDoors";
import { declareStorageDrawers } from "./declareStorageDrawers";
import { declareStorageFaces } from "./declareStorageFaces";
import { declareStorageLegs } from "./declareStorageLegs";
import { declareStorageShelves } from "./declareStorageShelves";

/**
 * A hollow case with its front toward `+Z`, on the floor, on a base board or on
 * legs, with what its form puts before it and in it.
 *
 * @param count The drawers or shelves that share its height.
 */
export function declareStorage(
  params: AutoMovieArchetypeStorage.IParams,
  form: Readonly<AutoMovieArchetypeStorage.IForm>,
  count: number,
  draw: IAutoMovieModelDraw<Dimension>,
): IAutoMovieModelDeclaration<AutoMovieArchetypeStorage.Affordance, Dimension> {
  const width = quantity<Dimension>("width");
  const height = quantity<Dimension>("height");
  const depth = quantity<Dimension>("depth");
  const panel = quantity<Dimension>("panel");
  const plinth = quantity<Dimension>("plinth");
  const raised: boolean = form.base === "plinth";
  const steel: boolean = form.matter === "steel";
  const body: IStorageCase = {
    foot: form.base === "legs" ? quantity<Dimension>("legs") : 0,
    below: raised ? plinth : 0,
    tall: raised ? difference(height, plinth) : height,
    deep:
      form.front === "open"
        ? depth
        : difference(depth, quantity<Dimension>("leaf")),
    inner: difference(width, scaled(2, panel)),
    floor: raised
      ? { part: "plinth", height: plinth }
      : { part: "bottom", height: panel },
    colors: { ...form.colors, ...params.colors },
    finish: {
      roughness: STORAGE_ROUGHNESS[form.matter],
      ...(steel ? { surface: "steel" } : {}),
    },
  };
  const shell = declareHollowCase<Dimension>(
    { width, height, depth: body.deep, panel, floor: body.floor },
    { y: body.foot, z: scaled(-0.5, depth) },
    { color: body.colors.case, ...body.finish },
  );
  const added: readonly IStorageParts[] = [
    ...(form.base === "legs" ? [declareStorageLegs(body)] : []),
    ...(form.front === "doors" ? [declareStorageDoors(body, form.hinges)] : []),
    ...(form.front !== "drawers" && form.shelves === "hat"
      ? [declareStorageShelves(body, form.shelves, count)]
      : []),
  ];
  // The whole bay depends on a valid count, including its slide and clearance relations.
  const groups: readonly IAutoMovieModelDeclaration.IGroup<Dimension>[] =
    form.front === "drawers" ? [{
      index: "bay",
      count: { name: "drawers", value: count, least: 1, most: MOST_COPIES, reason: "A chest has a drawer." },
      atFirst: declareStorageDrawers(body, count),
    }] : form.shelves === "hat" ? [] : [{
      index: "shelf",
      count: { name: "shelves", value: count, least: 0, most: MOST_COPIES, reason: "A case can be one space." },
      atFirst: declareStorageShelves(body, form.shelves, count),
    }];
  return {
    type: "model",
    location: params.location,
    id: params.id ?? "storage",
    name: form.name,
    draw,
    groups,
    parts: [...shell.parts, ...added.flatMap(({ parts }) => parts)],
    repeats: added.flatMap(({ repeats }) => repeats),
    fits: added.flatMap(({ fits }) => fits),
    connections: [
      ...shell.connections,
      ...added.flatMap(({ connections }) => connections),
    ],
    joints: added.flatMap(({ joints }) => joints),
    sites: touching([
      ...declareStorageFaces(width, sum(body.foot, height), depth),
      ...added.flatMap(({ sites }) => sites),
    ]),
    relations: added.flatMap(({ relations }) => relations),
    physics: {
      mass: quantity<Dimension>("mass"),
      material: "composite",
      acoustic: steel ? "metal" : "wood",
      ...(steel ? { rests: "steel" } : {}),
    },
  };
}

type Dimension = AutoMovieArchetypeStorage.Dimension;
