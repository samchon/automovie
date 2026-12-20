/** Check RFC 4648 groups without stacking a regex match per quartet. */
export function isPaddedBase64(data: string): boolean {
  return data.length > 0 &&
    data.length % 4 === 0 &&
    /^[A-Za-z0-9+/]+={0,2}$/.test(data);
}
