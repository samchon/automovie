import type {
  IAutoMovieModelConnection,
  IAutoMovieModelDeclaration,
  IAutoMovieModelDraw,
  IAutoMovieModelElement,
  IAutoMovieModelSite,
} from "@automovie/interface";

import type { AutoMovieArchetypeTennisNet } from "../../models/sport/court/AutoMovieArchetypeTennisNet";
import type { AutoMovieArchetypeGoal } from "../../models/sport/field/AutoMovieArchetypeGoal";
import { touching } from "../contact-surfaces/touching";
import { GOAL_BUILD_NAMES } from "./GOAL_BUILD_NAMES";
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
  draw: IAutoMovieModelDraw<AutoMovieArchetypeGoal.Dimension>,
  params: AutoMovieArchetypeTennisNet.IParams,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeTennisNet.Affordance,
  AutoMovieArchetypeGoal.Dimension
> {
  const { cord, strap, above, tape: band, pitch, twine, panel } = {
    ...TENNIS_NET_BUILD,
    ...params.build,
  };
  const height = { dimension: "height" } as const;
  const post = { dimension: "post" } as const;
  const bar = { dimension: "bar" } as const;
  const mass = { dimension: "mass" } as const;
  const across = (side: number) => ({
    operator: "+",
    left: { operator: "*", left: { dimension: "width" }, right: side * 0.5 },
    right: { operator: "*", left: { dimension: "offset" }, right: side },
  } as const);
  const tall = ({
    operator: "+",
    left: { dimension: "post" },
    right: above,
  } as const);
  // The tape hangs from the cord's top, and the netting ends behind it.
  /** A measure of the cord, tape and twine, metres. */
  const fold: number = (cord - band) / 2;
  const hem: number = cord / 2 - band + twine;
  const foot: number = twine / 2;
  const binding: number = cord + twine;
  const bound: number = binding / 2;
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
    { name: "left", side: "Left", site: "leftPost", x: across(1) },
    { name: "right", side: "Right", site: "rightPost", x: across(-1) },
  ] as const;
  function tape(
    part: string,
    broad: number,
    from: IAutoMovieModelDeclaration.IBind<{ x: number; y: number }, AutoMovieArchetypeGoal.Dimension>,
    to: IAutoMovieModelDeclaration.IBind<{ x: number; y: number }, AutoMovieArchetypeGoal.Dimension>,
    normal: { x: number; y: number; z: number },
  ): IAutoMovieModelDeclaration.INode<IAutoMovieModelElement, AutoMovieArchetypeGoal.Dimension> {
    const half: number = broad / 2;
    return {
      id: part,
      color: "#f7f7f7",
      shape: {
        type: "sweep",
        sweep: {
          spine: {
            points: [
              { ...from, z: 0 },
              { ...to, z: 0 },
            ],
            normal,
          },
          correspondence: "parameter",
          stations: [
            {
              at: 0,
              section: {
                type: "polygon",
                points: [
                  { x: -half, y: -bound },
                  { x: half, y: -bound },
                  { x: half, y: bound },
                  { x: -half, y: bound },
                ],
              },
            },
          ],
        },
      },
    };
  }
  return {
    type: "model",
    location: params.location,
    id: params.id ?? "tennisNet",
    name: GOAL_BUILD_NAMES.tennisNet,
    draw,
    parts: [
      ...sides.flatMap((
        { name, side, x },
      ): IAutoMovieModelDeclaration.INode<IAutoMovieModelElement, AutoMovieArchetypeGoal.Dimension>[] => [
        {
          id: `post-${name}`,
          color: "#2e5d3a",
          shape: { type: "box", width: bar, height: tall, depth: bar },
        },
        {
          id: `cord-${name}`,
          color: "#f7f7f7",
          shape: {
            type: "strut",
            radius: cord / 2,
            from: { part: null, offset: { x, y: post } },
            to: { part: null, offset: { y: height } },
          },
        },
        {
          // An undrawn panel that stops the ball and weighs behind the netting,
          // from the court up to the cord.
          id: `net-${name}`,
          color: "#1d1d1d",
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
          color: "#1d1d1d",
          shape: {
            type: "net",
            corners: [
              { x: 0, y: foot },
              { x, y: foot },
              { x, y: postHem },
              { x: 0, y: centreHem },
            ],
            pitch,
            width: twine,
            depth: twine,
            lap: (2 * twine) / 3,
          },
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
    connections: sides.map((
      { name, x },
    ): IAutoMovieModelDeclaration.INode<IAutoMovieModelConnection, AutoMovieArchetypeGoal.Dimension> => ({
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
        }): IAutoMovieModelDeclaration.INode<IAutoMovieModelSite<AutoMovieArchetypeTennisNet.Affordance>, AutoMovieArchetypeGoal.Dimension> => ({
          id: site,
          symmetry: "half",
          at: {
            part: `post-${name}`,
            facing: { out: { x: 0, y: 0, z: 1 }, along: { x: 0, y: 1, z: 0 } },
          },
          grip: "power",
          aperture: bar,
          length: tall,
        }),
      ),
      ...(params.mesh === undefined
        ? []
        : [
            netHem<AutoMovieArchetypeTennisNet.Hem, AutoMovieArchetypeGoal.Dimension>(
              "hemStrap",
              { x: 0, y: 0, z: 0 },
              { x: 0, y: height, z: 0 },
              { x: 0, y: 0, z: 1 },
              strap,
            ),
            ...sides.flatMap(({ side, x }) => [
              netHem<AutoMovieArchetypeTennisNet.Hem, AutoMovieArchetypeGoal.Dimension>(
                `hemCord${side}`,
                { x, y: post, z: 0 },
                { x: 0, y: height, z: 0 },
                { x: 0, y: 0, z: 1 },
                2 * band,
              ),
              netHem<AutoMovieArchetypeTennisNet.Hem, AutoMovieArchetypeGoal.Dimension>(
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
