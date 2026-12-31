import type {
  AutoMoviePhysicsFlight,
  AutoMoviePhysicsInfluencePreparing,
} from "@automovie/physics";

import type { IFlightInput } from "./IFlightInput";

/**
 * Write what is asked of a flight so that two flights can be compared by their values.
 *
 * Bodies and statements are numbered in the order in which they are named here. Physics only tells them apart by
 * their numbers, so no force and no time depends on these. The functions that take doubts about a frame are left out,
 * because they only tell a finding.
 *
 * @param body Id of the body that flies.
 * @param asked What is asked beside the forces.
 * @param forces What acts on it, or `null` when only weight does.
 */
export function inputOfFlight<Asked extends Pick<AutoMoviePhysicsFlight.IProps, "body" | "wishes">>(
  body: string,
  asked: Asked,
  forces: AutoMoviePhysicsInfluencePreparing.IProps | null,
): IFlightInput<Asked> {
  const bodies: number[] = [];
  const statements: number[] = [];
  const placeIn = (list: number[], number: number): number => {
    const known: number = list.indexOf(number);
    return known >= 0 ? known : list.push(number) - 1;
  };
  const bodyOf = (number: number): number => placeIn(bodies, number);
  const renumber = <One extends { readonly statement: number }>(one: One): One => ({
    ...one,
    statement: placeIn(statements, one.statement),
  });

  const writeFrame = (frame: IFrame): IFrame => {
    switch (frame.type) {
      case "link":
      case "points":
        return { ...frame, body: bodyOf(frame.body) };
      case "made": {
        const { undecided: _undecided, ...rest } = frame;
        return { ...rest, members: frame.members.map((member) => ({ ...member, frame: writeFrame(member.frame) })) };
      }
      case "moves":
      case "told":
        return frame;
    }
  };
  const writeReach = ({ on, only }: IOn): IOn => ({
    on: on.map(bodyOf),
    ...(only && { only: only.map((one) => ({ ...one, body: bodyOf(one.body) })) }),
  });
  const writeLaw = (law: ILaw): ILaw => {
    switch (law.type) {
      case "force":
      case "impulse":
        return { ...renumber(law), at: writeFrame(law.at), in: writeFrame(law.in) };
      case "tie":
        return { ...renumber(law), a: writeFrame(law.a), b: writeFrame(law.b), over: law.over.map(writeFrame) };
      case "field":
        return { ...renumber(law), ...writeReach(law), in: writeFrame(law.in) };
      case "fluid":
        return { ...renumber(law), ...writeReach(law), surface: writeFrame(law.surface) };
    }
  };

  return {
    body,
    asked: {
      ...asked,
      body: { ...asked.body, body: bodyOf(asked.body.body) },
      wishes: asked.wishes.map(renumber),
    },
    forces: forces && {
      ...forces,
      body: { ...forces.body, body: bodyOf(forces.body.body) },
      laws: forces.laws.map(writeLaw),
    },
    bodies,
    statements,
  };
}

type IFrame = AutoMoviePhysicsInfluencePreparing.IFrame;
type ILaw = AutoMoviePhysicsInfluencePreparing.ILaw;
type IOn = AutoMoviePhysicsInfluencePreparing.ILaw.IOn;
