/** An addition on the coordinate `turn` of one hinge, as many degrees as its law says. */
export function addOver<const During, const Law>(
  id: string,
  body: string,
  hinge: string,
  during: During,
  law: Law,
  ramp: number = 0,
) {
  return {
    type: "addition" as const, id, during, law, ramp,
    on: [{ type: "coordinate" as const, coordinate: { body, of: hinge, axis: "turn" }, factor: 1 }],
  };
}
