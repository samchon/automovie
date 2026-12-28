/** The exact decimal order of a numbered entry, ignoring leading zeroes. */
export function leadingNumber(name: string): bigint | undefined {
  const digits: string | undefined = /^(\d+)-/u.exec(name)?.[1];
  return digits === undefined ? undefined : BigInt(digits);
}
