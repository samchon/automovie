import type {
  IAutoMovieAffordance,
  IAutoMovieModelReader,
} from "@automovie/interface";

/** Request the entire measured travel for each selected opening. */
export function openCaptureJoints(
  ids: readonly string[],
): (contacts: readonly IAutoMovieAffordance[]) => IAutoMovieModelReader.IState {
  return (contacts) =>
    Object.fromEntries(
      ids.map((id) => {
        const travel = contacts.find((contact) => contact.id === id)?.travel;
        if (travel === undefined || travel === null || !(travel > 0))
          throw new RangeError(`Capture requires positive travel for ${id}`);
        return [id, [travel]];
      }),
    );
}
