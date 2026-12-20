import type {
  IAutoMovieModelConnection,
  IAutoMovieModelDeclaration,
  IAutoMovieModelDraw,
  IAutoMovieModelElement,
  IAutoMovieModelSite,
} from "@automovie/interface";

import type { AutoMovieArchetypeTennisNet } from "../../models/sport/court/AutoMovieArchetypeTennisNet";
import type { AutoMovieArchetypeGoal } from "../../models/sport/field/AutoMovieArchetypeGoal";
import { TENNIS_NET_PITCH } from "../racquet-geometry/TENNIS_NET_PITCH";
import { TENNIS_NET_TAPE } from "../racquet-geometry/TENNIS_NET_TAPE";
import { TENNIS_NET_TWINE } from "../racquet-geometry/TENNIS_NET_TWINE";
import { GOAL_BUILD_NAMES } from "./GOAL_BUILD_NAMES";
import { TENNIS_NET_CORD } from "./TENNIS_NET_CORD";
import { TENNIS_NET_POST_ABOVE } from "./TENNIS_NET_POST_ABOVE";
import { TENNIS_NET_STRAP } from "./TENNIS_NET_STRAP";
import { TENNIS_NET_THICKNESS } from "./TENNIS_NET_THICKNESS";

/**
 * Square posts outside the court with a cord that falls from them to the centre
 * strap, and the taped net under it.
 */
export function declareTennisNet(
  draw: IAutoMovieModelDraw<AutoMovieArchetypeGoal.Dimension>,
  params: AutoMovieArchetypeTennisNet.IParams,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeTennisNet.Affordance,
  AutoMovieArchetypeGoal.Dimension
> {
  const height = { dimension: "height" } as const;
  const post = { dimension: "post" } as const;
  const bar = { dimension: "bar" } as const;
  const mass = { dimension: "mass" } as const;
  const across = (side: number) => ({ operator: "+", left: { operator: "*", left: { dimension: "width" }, right: side * 0.5 }, right: { operator: "*", left: { dimension: "offset" }, right: side } } as const);
  const span = across(1);
  const tall = ({ operator: "+", left: { dimension: "post" }, right: TENNIS_NET_POST_ABOVE } as const);
  // The tape hangs from the cord's top, and the netting ends behind it.
  /** A measure of the cord, tape and twine, metres. */
  const fold: number = (TENNIS_NET_CORD - TENNIS_NET_TAPE) / 2;
  const hem: number = TENNIS_NET_CORD / 2 - TENNIS_NET_TAPE + TENNIS_NET_TWINE;
  const foot: number = TENNIS_NET_TWINE / 2;
  const binding: number = TENNIS_NET_CORD + TENNIS_NET_TWINE;
  const bound: number = binding / 2;
  const postHem = ({ operator: "+", left: { dimension: "post" }, right: hem } as const);
  const centreHem = ({ operator: "+", left: { dimension: "height" }, right: hem } as const);
  const postFold = ({ operator: "+", left: { dimension: "post" }, right: fold } as const);
  const centreFold = ({ operator: "+", left: { dimension: "height" }, right: fold } as const);
  const sides = [
    { name: "left", site: "leftPost", x: span, inner: "min" },
    { name: "right", site: "rightPost", x: across(-1), inner: "max" },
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
      ...sides.flatMap(({ name, x }): IAutoMovieModelDeclaration.INode<IAutoMovieModelElement, AutoMovieArchetypeGoal.Dimension>[] => [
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
            radius: TENNIS_NET_CORD / 2,
            from: { part: null, offset: { x, y: post } },
            to: { part: null, offset: { y: height } },
          },
        },
        {
          // An undrawn panel that stops the ball and weighs behind the netting.
          id: `net-${name}`,
          color: "#1d1d1d",
          density: params.netDensity,
          opacity: 0,
          shape: {
            type: "box",
            width: span,
            height,
            depth: TENNIS_NET_THICKNESS,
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
            pitch: TENNIS_NET_PITCH,
            width: TENNIS_NET_TWINE,
            depth: TENNIS_NET_TWINE,
            lap: (2 * TENNIS_NET_TWINE) / 3,
          },
        },
        tape(
          `net-tape-${name}`,
          TENNIS_NET_TAPE,
          { x, y: postFold },
          { x: 0, y: centreFold },
          { x: 0, y: 1, z: 0 },
        ),
      ]),
      tape(
        "net-strap",
        TENNIS_NET_STRAP,
        { x: 0, y: 0 },
        { x: 0, y: centreFold },
        { x: 1, y: 0, z: 0 },
      ),
    ],
    connections: sides.flatMap(({ name, x, inner }): IAutoMovieModelDeclaration.INode<IAutoMovieModelConnection, AutoMovieArchetypeGoal.Dimension>[] => [
      {
        parent: { part: null, offset: { x } },
        child: { part: `post-${name}`, align: { y: "min" } },
      },
      {
        // The panel runs from the middle out to its post.
        parent: { part: null },
        child: {
          part: `net-${name}`,
          align: { x: inner, y: "min" },
        },
      },
    ]),
    sites: [
      {
        id: "top",
        kind: "ledge",
        at: { part: null, offset: { y: height } },
        length: TENNIS_NET_STRAP,
      },
      ...sides.map(
        ({
          name,
          site,
        }): IAutoMovieModelDeclaration.INode<IAutoMovieModelSite<AutoMovieArchetypeTennisNet.Affordance>, AutoMovieArchetypeGoal.Dimension> => ({
          id: site,
          kind: "bar",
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
    ],
    physics: { mass, material: "composite", acoustic: "metal" },
  };
}
