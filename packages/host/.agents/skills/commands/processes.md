# Run a command

Use the same interrupt handler for every command. On the first `SIGINT` or `SIGTERM`, remove both listeners and abort the command so Node handles a repeated signal. Remove both listeners when the command ends without a signal.

Follow the [publication rules](publish.md#install-files) when a signal arrives during installation.

## Child processes

Serialize input before spawning a child so a serialization failure leaves no child.

On abort, stop the child and destroy its output pipes. A descendant can hold a pipe open and delay the close event.

## Release resources

Release every lease on every exit path. Close the browser before its page server.

Print the outcome only after release.

If the operation and cleanup both fail, report both failures with the operation's failure as the cause.
