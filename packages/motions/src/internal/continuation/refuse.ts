/**
 * Report the exact unsupported branch premise to the host.
 */
export function refuse(reason: string): never {
  throw new Error(`Human performance continuation: ${reason}.`);
}
