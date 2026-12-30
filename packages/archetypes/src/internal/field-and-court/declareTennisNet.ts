import type {
  IAutoMovieModelConnection,
  IAutoMovieModelDeclaration,
  IAutoMovieModelDraw,
  IAutoMovieModelElement,
  IAutoMovieModelSite,
} from "@automovie/interface";

import type { AutoMovieArchetypeTennisNet } from "../../models/sport/court/AutoMovieArchetypeTennisNet";
import { difference } from "../authored-measures/difference";
import { scaled } from "../authored-measures/scaled";
import { sum } from "../authored-measures/sum";
import { squareNet } from "../contact-surfaces/squareNet";
import { touching } from "../contact-surfaces/touching";
import { COURT_COLORS } from "./COURT_COLORS";
import { TENNIS_NET_BUILD } from "./TENNIS_NET_BUILD";
import { limpNet } from "./limpNet";
import { netHem } from "./netHem";

/**
 * Square posts outside the court with a cord that falls from them to the centre
 * strap, and the taped net under it.
 *
 * The undrawn panel behind each half is what a ball meets and what has the
 * net's mass. With a measured mesh it hangs limp from the cord, its post and the
 * centre strap, and gives under the ball.
 */
export function declareTennisNet(
  draw: IAutoMovieModelDraw<AutoMovieArchetypeTennisNet.Dimension>,
  params: AutoMovieArchetypeTennisNet.IParams,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeTennisNet.Affordance,
  AutoMovieArchetypeTennisNet.Dimension
> {
  const { cord, strap, above, tape: band, pitch, twine, panel } = {
    ...TENNIS_NET_BUILD,
    ...params.build,
  };
  const colors = { ...COURT_COLORS.tennisNet, ...params.colors };
  const height = { dimension: "height" } as const;
  const post = { dimension: "post" } as const;
  const bar = { dimension: "bar" } as const;
  const mass = { dimension: "mass" } as const;
  const across = (side: number) => ({
    operator: "+",
    left: { operator: "*", left: { dimension: "width" }, right: { operator: "*" as const, left: side, right: 0.5 } },
    right: { operator: "*", left: { dimension: "offset" }, right: side },
  } as const);
  const tall = ({
    operator: "+",
    left: { dimension: "post" },
    right: above,
  } as const);
  // The tape hangs from the cord's top, and the netting ends behind it.
  /** A measure of the cord, tape and twine, metres. */
  const radius = scaled<AutoMovieArchetypeTennisNet.Dimension>(0.5, cord);
  const fold = difference(radius, scaled<AutoMovieArchetypeTennisNet.Dimension>(0.5, band));
  const hem = sum(difference(radius, band), twine);
  const foot = scaled<AutoMovieArchetypeTennisNet.Dimension>(0.5, twine);
  const binding = sum<AutoMovieArchetypeTennisNet.Dimension>(cord, twine);
  const postHem = ({
    operator: "+",
    left: { dimension: "post" },
    right: hem,
  } as const);
  const centreHem = ({
    operator: "+",
    left: { dimension: "height" },
    right: hem,
  } as const);
  const postFold = ({
    operator: "+",
    left: { dimension: "post" },
    right: fold,
  } as const);
  const centreFold = ({
    operator: "+",
    left: { dimension: "height" },
    right: fold,
  } as const);
  const sides = [
    { name: "left", side: "Left", site: "leftPost", toward: 1, x: across(1) },
    {
      name: "right",
      side: "Right",
      site: "rightPost",
      toward: -1,
      x: across(-1),
    },
  ] as const;
  function tape(
    part: string,
    broad: number,
    from: IAutoMovieModelDeclaration.IBind<{ x: number; y: number }, AutoMovieArchetypeTennisNet.Dimension>,
    to: IAutoMovieModelDeclaration.IBind<{ x: number; y: number }, AutoMovieArchetypeTennisNet.Dimension>,
    across: { x: number; y: number; z: number },
  ): IAutoMovieModelDeclaration.INode<IAutoMovieModelElement, AutoMovieArchetypeTennisNet.Dimension> {
    return {
      id: part,
      color: colors.tape,
      drawn: true,
      shape: {
        type: "strut",
        section: { width: broad, depth: binding, across },
        from: { part: null, offset: from },
        to: { part: null, offset: to },
      },
    };
  }
  return {
    type: "model",
    location: params.location,
    id: params.id ?? "tennisNet",
    name: "tennis net",
    draw,
    parts: [
      ...sides.flatMap((
        { name, side, toward, x },
      ): IAutoMovieModelDeclaration.INode<IAutoMovieModelElement, AutoMovieArchetypeTennisNet.Dimension>[] => [
        {
          id: `post-${name}`,
          color: colors.post,
          shape: { type: "box", width: bar, height: tall, depth: bar },
        },
        {
          id: `cord-${name}`,
          color: colors.tape,
          shape: {
            type: "strut",
            radius,
            from: { part: null, offset: { x, y: post } },
            to: { part: null, offset: { y: height } },
          },
        },
        {
          // An undrawn panel that stops the ball and weighs behind the netting,
          // from the court up to the cord.
          id: `net-${name}`,
          color: colors.net,
          ...(params.mesh === undefined
            ? { density: params.netDensity }
            : limpNet(
                params.mesh,
                { pitch, twine },
                [`hemCord${side}`, `hemPost${side}`, "hemStrap"],
                [`net-twine-${name}`],
              )),
          opacity: 0,
          shape: {
            type: "extrusion",
            outer: [
              { x: 0, y: 0 },
              { x, y: 0 },
              { x, y: post },
              { x: 0, y: height },
            ],
            depth: panel,
          },
        },
        {
          id: `net-twine-${name}`,
          color: colors.net,
          drawn: true,
          shape: squareNet<AutoMovieArchetypeTennisNet.Dimension>({
            corners: [
              { x: 0, y: foot },
              { x, y: foot },
              { x, y: postHem },
              { x: 0, y: centreHem },
            ],
            pitch,
            twine,
            // The upright strings stand before the level ones on both halves.
            lap: scaled<AutoMovieArchetypeTennisNet.Dimension>(toward, scaled(2 / 3, twine)),
          }),
        },
        tape(
          `net-tape-${name}`,
          band,
          { x, y: postFold },
          { x: 0, y: centreFold },
          { x: 0, y: 1, z: 0 },
        ),
      ]),
      tape(
        "net-strap",
        strap,
        { x: 0, y: 0 },
        { x: 0, y: centreFold },
        { x: 1, y: 0, z: 0 },
      ),
    ],
    // The tape folds over the cord and the netting, which all end in the posts' axes.
    fits: [
      {
        parts: ["net-strap", ...sides.flatMap(({ name }) => [`cord-${name}`, `net-twine-${name}`, `net-tape-${name}`])],
        depth: scaled(0.5, binding),
      },
      ...sides.map(({ name }) => ({
        parts: [`post-${name}`, `cord-${name}`, `net-twine-${name}`, `net-tape-${name}`],
        depth: { operator: "*" as const, left: 0.5, right: bar },
      })),
    ],
    connections: sides.map((
      { name, x },
    ): IAutoMovieModelDeclaration.INode<IAutoMovieModelConnection, AutoMovieArchetypeTennisNet.Dimension> => ({
      parent: { part: null, offset: { x } },
      child: { part: `post-${name}`, align: { y: "min" } },
    })),
    sites: touching([
      {
        id: "top",
        at: { part: null, offset: { y: height } },
        length: strap,
      },
      ...sides.map(
        ({
          name,
          site,
        }): IAutoMovieModelDeclaration.INode<IAutoMovieModelSite<AutoMovieArchetypeTennisNet.Affordance>, AutoMovieArchetypeTennisNet.Dimension> => ({
          id: site,
          symmetry: "half",
          at: {
            part: `post-${name}`,
            facing: { out: { x: 0, y: 0, z: 1 }, along: { x: 0, y: 1, z: 0 } },
          },
          aperture: bar,
          length: tall,
        }),
      ),
      ...(params.mesh === undefined
        ? []
        : [
            netHem<AutoMovieArchetypeTennisNet.Hem, AutoMovieArchetypeTennisNet.Dimension>(
              "hemStrap",
              { x: 0, y: 0, z: 0 },
              { x: 0, y: height, z: 0 },
              { x: 0, y: 0, z: 1 },
              strap,
            ),
            ...sides.flatMap(({ side, x }) => [
              netHem<AutoMovieArchetypeTennisNet.Hem, AutoMovieArchetypeTennisNet.Dimension>(
                `hemCord${side}`,
                { x, y: post, z: 0 },
                { x: 0, y: height, z: 0 },
                { x: 0, y: 0, z: 1 },
                scaled<AutoMovieArchetypeTennisNet.Dimension>(2, band),
              ),
              netHem<AutoMovieArchetypeTennisNet.Hem, AutoMovieArchetypeTennisNet.Dimension>(
                `hemPost${side}`,
                { x, y: 0, z: 0 },
                { x, y: post, z: 0 },
                { x: 0, y: 0, z: 1 },
                strap,
              ),
            ]),
          ]),
    ]),
    physics: { mass, material: "composite", acoustic: "metal" },
  };
}
