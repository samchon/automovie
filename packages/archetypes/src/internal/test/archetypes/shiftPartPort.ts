import type { IPartFixture } from "./IPartFixture";

/** How far a public port goes from its place at rest, metres. */
export function shiftPartPort(
  fixture: IPartFixture,
  id: string,
  port: string,
  values: Readonly<Record<string, number>>,
): IPartFixture.Triple {
  const rest: IPartFixture.Triple = fixture.port(id, port).at;
  const { at } = fixture.port(id, port, values);
  return [at[0] - rest[0], at[1] - rest[1], at[2] - rest[2]];
}
