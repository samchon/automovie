import type { IAutoMovieCountedGroup, IAutoMovieModelDeclaration } from "@automovie/interface";

import { difference } from "../authored-measures/difference";
import { scaled } from "../authored-measures/scaled";
import { sum } from "../authored-measures/sum";
import type { IRadialLimbs } from "./IRadialLimbs";

/** Radial limbs with one ball joint per link. The first link keeps the limb's plain name. */
export function declareRadialLimbs<D extends string>(
  limbs: IRadialLimbs<D>,
): IAutoMovieModelDeclaration.IGroup<D> {
  type Scope = D | IAutoMovieCountedGroup.Index;
  type Body = IAutoMovieModelDeclaration.IGroupBody<D>;
  const { count, links, root, tip } = limbs;
  const turn = scaled<Scope>({ operator: "/", left: 360, right: count.value }, { dimension: "{limb.previous}" });
  const lateral = {
    x: { function: "sin", of: turn },
    y: scaled<Scope>(-1, { function: "cos", of: turn }),
    z: 0,
  } as const;
  const place = (index: IAutoMovieModelDeclaration.IExpression<Scope>) => {
    const share = { operator: "/", left: index, right: links.value } as const;
    const remaining = difference<Scope>(1, share);
    return {
      part: null,
      offset: { z: sum<Scope>(scaled(remaining, root.along), scaled(share, tip.along)) },
      turn: { z: turn },
      reach: { x: sum<Scope>(scaled(remaining, root.out), scaled(share, tip.out)) },
    };
  };
  const chain = ({ part, joint, rides }: IRadialLimbs<D>["names"][number]): Body => {
    const section = (
      id: string,
      of: string,
      parent: string | null,
      start: IAutoMovieModelDeclaration.IExpression<Scope>,
      end: IAutoMovieModelDeclaration.IExpression<Scope>,
      previous?: string,
    ): Body => ({
      parts: [{
        id,
        roughness: 0.8,
        color: limbs.color,
        shape: { type: "strut", radius: limbs.radius, round: true, from: place(start), to: place(end) },
      }],
      joints: [{
        ...limbs.limits,
        id: of, kind: "ball", at: { part: id, align: { y: "min" } }, lateral,
        carries: [id], rides: parent,
      }],
      ...(previous === undefined ? {} : { fits: [{ parts: [previous, id], depth: scaled(2, limbs.radius) }] }),
    });
    const further = (suffix: string) => section(
      part + "Link{link}", joint + "Link{link}", joint + suffix,
      { dimension: "{link.previous}" }, { dimension: "{link}" }, part + suffix,
    );
    return {
      ...section(part, joint, rides ?? null, 0, 1),
      groups: [{
        count: links, index: "link", first: 2, extra: -1,
        atFirst: further(""), afterFirst: further("Link{link.previous}"),
      }],
    };
  };
  return {
    count: links, index: "chain",
    atFirst: {
      groups: [{
        count, index: "limb", first: 1,
        each: limbs.attachment, cycle: limbs.names.map(chain),
      }],
    },
  };
}
