/**
 * Read the Human input a take source registers for a shot, refusing a shot it
 * does not register itself, such as a name inherited from `Object.prototype`.
 *
 * @param human The source's Human inputs by shot.
 * @param shot The anchored shot.
 * @returns The shot's input.
 * @throws {Error} When the source registers no input for the shot.
 */
export function readMotionTakeHumanInput<Input>(
  human: Readonly<Record<string, Input>>,
  shot: string,
): Input {
  const input: Input | undefined = human[shot];
  if (input === undefined || !Object.hasOwn(human, shot))
    throw new Error(
      `take-provider: no Human source registered for shot ${shot}`,
    );
  return input;
}
