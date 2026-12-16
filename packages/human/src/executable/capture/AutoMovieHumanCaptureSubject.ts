import { readHumanCapturePerson } from "./readHumanCapturePerson";

/**
 * Resolves a capture subject name to its person and pose.
 */
export namespace AutoMovieHumanCaptureSubject {
  /*
   * The Human capture subject name to resolve.
   */
  export interface IInput {
    /*
     * The person's name, optionally followed by `@pose`.
     */
    name: string;
  }

  /*
   * The person and pose selected by a subject name.
   */
  export interface IOutput {
    /*
     * The selected person's name.
     */
    person: string;

    /*
     * The selected pose name.
     */
    pose: string;
  }

  /*
   * Read a capture subject's name as the person and the pose it draws: `<person>` is the person in its canonical pose, and `<person>@<pose>` the person in another pose.
   *
   * It throws for a person the package does not define, listing the people it does, and for a pose the person is not drawn in, listing the poses it is.
   * Parameter input: The name of the person and pose to draw.
   * Returns: The person and the pose.
   */
  export function resolve(input: IInput): IOutput {
    const { name } = input;
    const at: number = name.indexOf("@");
    const person: string = at === -1 ? name : name.slice(0, at);
    const offered = readHumanCapturePerson(person);
    const pose: string = at === -1 ? offered.poses[0]! : name.slice(at + 1);
    if (!offered.poses.includes(pose))
      throw new Error(
        `Human person ${person} has no pose "${pose}"; it is drawn in ${offered.poses.join(", ")}`,
      );
    return { person, pose };
  }
}
