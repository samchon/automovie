/**
 * Ask one prepared reader the same questions forward, backward, in a drawn order and
 * from both ends in turn, each of them twice in a row.
 *
 * `fresh` holds what a reader answers that is asked one question alone, so a reader
 * whose memory changes no answer gives equal `kept` and `fresh`. All answers are
 * returned after the last question, which shows one that a later question wrote over.
 *
 * @param prepare Prepares a reader that has been asked nothing.
 * @throws RangeError when no question exercises the reader.
 */
export function readEveryOrder<Question, Answer>(
  prepare: () => (question: Question) => Answer,
  questions: readonly Question[],
): Record<"kept" | "fresh", Record<string, readonly (readonly Answer[])[]>> {
  if (questions.length === 0)
    throw new RangeError("At least one question must exercise the prepared reader");
  const forward: readonly number[] = questions.map((_, index) => index);
  const orders: Record<string, readonly number[]> = {
    forward,
    backward: [...forward].reverse(),
    drawn: draw(forward),
    ends: forward.map((at) =>
      at % 2 === 0 ? at / 2 : questions.length - (at + 1) / 2,
    ),
  };
  const alone: readonly Answer[] = questions.map((question) =>
    prepare()(question),
  );
  const kept: Record<string, readonly (readonly Answer[])[]> = {};
  const fresh: Record<string, readonly (readonly Answer[])[]> = {};
  for (const [name, order] of Object.entries(orders)) {
    const read: (question: Question) => Answer = prepare();
    const answers: Answer[][] = questions.map(() => []);
    for (const at of order)
      for (let time: number = 0; time < 2; ++time)
        answers[at]!.push(read(questions[at]!));
    kept[name] = answers;
    fresh[name] = alone.map((answer) => [answer, answer]);
  }
  return { kept, fresh };
}

/** Exchange the entries from the last on, by numbers that are the same on every run. */
function draw(order: readonly number[]): readonly number[] {
  const drawn: number[] = [...order];
  let state: number = 1;
  for (let at: number = drawn.length - 1; at > 0; --at) {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
    const other: number = Math.floor((state / 0x100000000) * (at + 1));
    [drawn[at], drawn[other]] = [drawn[other]!, drawn[at]!];
  }
  return drawn;
}
