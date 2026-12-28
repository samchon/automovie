/**
 * Write a world frame as the text that a sealed record hashes.
 *
 * Every world is measured in metres with `+Y` up, so only the name differs. Stored records
 * hold digests of this text, so its members and their order stay as they are.
 */
export function describeWorldFrame(id: string): string {
  return JSON.stringify({ id, up: "y", metersPerUnit: 1 });
}
