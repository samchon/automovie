import * as net from "node:net";

/** Ask the operating system for an available loopback port. */
export function findAvailableLoopbackPort(): Promise<number> {
  return new Promise<number>(
    (resolve: (port: number) => void, reject: (error: Error) => void): void => {
      const server: net.Server = net.createServer();
      server.once("error", reject);
      server.listen(0, "127.0.0.1", (): void => {
        const address: net.AddressInfo = server.address() as net.AddressInfo;
        server.close((): void => resolve(address.port));
      });
    },
  );
}
