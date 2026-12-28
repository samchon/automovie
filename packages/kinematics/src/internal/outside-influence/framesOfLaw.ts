import { AutoMovieGeometryRigidTransform } from "@automovie/geometry";
import type {
  IAutoMovieResolvedFrame,
  IAutoMovieResolvedFrameFixed,
  IAutoMovieResolvedFrameLoose,
  IAutoMovieResolvedStaging,
  IAutoMovieRigMass,
  IAutoMovieRigidTransform,
} from "@automovie/interface";
import type {
  AutoMoviePhysicsInfluencePreparing,
  AutoMoviePhysicsLooseSimulation,
} from "@automovie/physics";

import type { IRootCurves } from "../curve-writing/IRootCurves";
import { WORLD } from "../frame-moving/WORLD";
import { linkFrame } from "../staging-reporting/linkFrame";

/**
 * Prepare the writing of the frames of a statement for physics.
 *
 * A frame on a link of which physics knows the movement stays on that link, and one
 * on matter that physics moves on the points of it, with their weights. One that
 * a rule places from such frames is handed over with its rule and all that it is
 * placed from, so physics reads it in the state that it has just found and hands a
 * push on it to whoever bears it. Any other frame gets its finished movement, and
 * so does one that is read at another second or where a base has it.
 *
 * @param props.finds Whether physics itself knows how a link moves, or matter,
 *   which is a loose part without a link.
 * @param props.carries Whether physics takes a push on a link.
 * @param props.groupOf Gives the bodies of a common mass with all that they
 *   carry, which are the same over the time for which the frames are written.
 * @param props.weigh Gives the mass of each link of a body, which stays over that time.
 * @param props.track Gives the finished movement of a frame, or `null` when it
 *   cannot be followed, which is told.
 * @param props.undecided Takes a second at which a rule names no single frame.
 *   Absent, the answer holds no function.
 */
export function framesOfLaw(props: {
  readonly staging: Pick<IAutoMovieResolvedStaging, "bodies" | "staging">;
  readonly finds: (part: AutoMoviePhysicsLooseSimulation.IPart) => boolean;
  readonly carries: IOnLink;
  readonly groupOf: (bodies: Int32Array) => readonly number[];
  readonly weigh: (body: number) => readonly IAutoMovieRigMass[];
  readonly track: (frame: IAutoMovieResolvedFrame) => IRootCurves | null;
  readonly undecided?: IFrameMade["undecided"];
}): ILawFrames {
  const { staging, groupOf, track, undecided } = props;
  const { prepareCompose } = AutoMovieGeometryRigidTransform;
  const finds: IOnLink = ({ body, link }) =>
    props.finds({ body, link, loose: null });

  /** Write a frame on matter that physics moves, or `null` for any other. */
  function gather(
    { body, site, transform }: IAutoMovieResolvedFrameLoose,
    inside: IAutoMovieRigidTransform | null,
  ): AutoMoviePhysicsInfluencePreparing.IFramePoints | null {
    const { rig } = staging.bodies[body]!;
    const { on } = rig.rig.sites![site]!;
    const { loose } = rig.sites[site]!;
    if (on.type !== "loose" || !props.finds({ body, link: null, loose }))
      return null;
    // It has the axes that the matter tells, as a link has its own.
    const own: IAutoMovieRigidTransform = prepareCompose({
      position: WORLD.at.position,
      rotation: on.rotation ?? WORLD.at.rotation,
    })(transform);
    return {
      type: "points",
      body,
      part: loose,
      points: Uint32Array.from(on.points, ({ index }) => index),
      weights: Float64Array.from(on.points, ({ weight }) => weight),
      at: inside === null ? own : prepareCompose(own)(inside),
    };
  }

  /** Whether a link that stays one, or matter that physics moves, takes part in a frame. */
  function reaches(frame: IAutoMovieResolvedFrame, isLink: IOnLink): boolean {
    if (frame.type === "fixed") return isLink(frame);
    if (frame.type === "loose") return gather(frame, null) !== null;
    const { rule, of, bodies } = frame;
    const isOn = (body: number): boolean =>
      staging.bodies[body]!.rig.links.some((_, link) => isLink({ body, link }));
    switch (rule.type) {
      case "base":
        return false;
      case "mass":
        return groupOf(bodies).some(isOn);
      case "projected":
        return reaches(of[0]!, isLink) || Array.from(bodies).some(isOn);
      case "aimed":
      case "aligned":
      case "between":
      case "carried":
      case "delayed":
      case "held":
      case "offset":
        // One that stays is told by its own movement, also inside of others.
        return of.some((one) => reaches(one, isLink));
    }
  }

  /** @param inside A frame in this one, which is written in its place, or `null` for itself. */
  function write(
    frame: IAutoMovieResolvedFrame,
    inside: IAutoMovieRigidTransform | null,
    isLink: IOnLink,
  ): IFrame | null {
    if (frame.type === "fixed" && isLink(frame)) {
      const { body, link, transform } = frame;
      return {
        type: "link",
        body,
        link,
        at: inside === null ? transform : prepareCompose(transform)(inside),
      };
    }
    const matter: IFrame | null =
      frame.type === "loose" ? gather(frame, inside) : null;
    if (matter !== null) return matter;
    const follow = (): IFrame | null => {
      const move: IRootCurves | null = track(frame);
      if (move === null) return null;
      const own: IFrame = { type: "moves", move };
      return inside === null
        ? own
        : { type: "made", members: [{ frame: own, weight: 1 }], at: inside };
    };
    if (frame.type !== "derived" || !reaches(frame, isLink)) return follow();
    const make = (
      members: readonly IMemberAsked[],
      rule?: IFrameMade["rule"],
    ): IFrame | null => {
      const written: AutoMoviePhysicsInfluencePreparing.IFrameMade.IMember[] =
        [];
      for (const { of, weight, places = isLink } of members) {
        const own: IFrame | null = write(of, null, places);
        if (own === null) return null;
        written.push({ frame: own, weight });
      }
      return {
        type: "made",
        members: written,
        at: inside ?? WORLD.at,
        ...(rule === undefined ? {} : { rule }),
        ...(undecided === undefined ? {} : { undecided }),
      };
    };
    const { rule, of, bodies } = frame;
    switch (rule.type) {
      case "held":
      case "delayed":
      case "base":
        return follow();
      case "carried":
        return make(
          [
            { of: of[0]!, weight: 0, places: finds },
            { of: of[1]!, weight: 0, places: finds },
            { of: of[2]!, weight: 1 },
          ],
          { type: "carried" },
        );
      case "aligned":
        return make(
          [
            { of: of[0]!, weight: 1 },
            { of: of[1]!, weight: 0, places: finds },
          ],
          { type: "aligned" },
        );
      case "offset":
        return write(
          of[0]!,
          inside === null ? rule.by : prepareCompose(rule.by)(inside),
          isLink,
        );
      case "between":
        return make(
          rule.members.flatMap(({ weight }, index) =>
            weight === 0 ? [] : [{ of: of[index]!, weight }],
          ),
        );
      case "aimed":
        return make(
          [
            { of: of[0]!, weight: 1 },
            { of: of[1]!, weight: 0, places: finds },
          ],
          { type: "aimed", axis: rule.axis, upright: rule.upright ?? null },
        );
      case "projected": {
        const solids = Array.from(bodies).flatMap((body) =>
          staging.bodies[body]!.rig.rig.links.flatMap((link) =>
            link.solids.map((solid) => ({
              solid,
              of: linkFrame(body, numberOf(body, link.id)),
              weight: 1,
            })),
          ),
        );
        return make([{ of: of[0]!, weight: 1 }, ...solids], {
          type: "projected",
          along: rule.direction ?? { x: 0, y: -1, z: 0 },
          sunk: staging.staging.tolerance.distance,
          onto: solids.map(({ solid }) => solid),
        });
      }
      case "mass":
        return make(weigh(groupOf(bodies)), { type: "mass" });
    }
  }

  /** The masses of some bodies at their centres. Those that weigh nothing together count alike. */
  function weigh(bodies: readonly number[]): readonly IMemberAsked[] {
    const weighed = bodies.map((body) => {
      const links: readonly IAutoMovieRigMass[] = props.weigh(body);
      return links.map(({ centre, mass: weight }, link) => {
        const frame: IAutoMovieResolvedFrameFixed = linkFrame(body, link);
        return { frame, centre, weight, share: 1 / links.length };
      });
    });
    const isEmpty: boolean = weighed.flat().every(({ weight }) => weight === 0);
    return weighed.flat().flatMap(({ frame, centre, weight, share }) => {
      if (isEmpty) return [{ of: frame, weight: share }];
      const transform: IAutoMovieRigidTransform = {
        position: centre,
        rotation: WORLD.at.rotation,
      };
      return weight === 0 ? [] : [{ of: { ...frame, transform }, weight }];
    });
  }

  const linkIndices: Map<number, Map<string, number>> = new Map();
  function numberOf(body: number, id: string): number {
    let byId: Map<string, number> | undefined = linkIndices.get(body);
    if (byId === undefined) {
      byId = new Map();
      const { links } = staging.bodies[body]!.rig;
      for (let i: number = 0; i < links.length; ++i) byId.set(links[i]!.id, i);
      linkIndices.set(body, byId);
    }
    return byId.get(id) ?? -1;
  }
  return {
    place: (frame) => write(frame, null, finds),
    bear: (frame, inside = null) =>
      write(frame, inside, (link) => props.carries(link) || finds(link)),
  };
}

type IFrame = AutoMoviePhysicsInfluencePreparing.IFrame;
type IFrameMade = AutoMoviePhysicsInfluencePreparing.IFrameMade;
type IOnLink = (
  link: Pick<IAutoMovieResolvedFrameFixed, "body" | "link">,
) => boolean;

/** One of the frames from which a rule places another. */
interface IMemberAsked {
  readonly of: IAutoMovieResolvedFrame;
  readonly weight: number;

  /** Which links stay links in it, where it differs from the frame itself. */
  readonly places?: IOnLink;
}

/** The writing of the frames of an influence. `null` stands for one that cannot be followed. */
interface ILawFrames {
  /** Write a frame that only gives axes or a place. */
  readonly place: (frame: IAutoMovieResolvedFrame) => IFrame | null;

  /** Write a frame that takes a push, or another one inside it. */
  readonly bear: (
    frame: IAutoMovieResolvedFrame,
    inside?: IAutoMovieRigidTransform | null,
  ) => IFrame | null;
}
